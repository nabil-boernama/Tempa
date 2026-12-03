#!/usr/bin/env bash
# Auto-deploy Tempa di VM (#10). Dijalankan systemd timer tiap 30 detik (deploy/systemd/).
# Jika main punya commit baru DAN job CI Backend serta Frontend di commit itu sukses,
# tarik kodenya lalu build ulang stack. Commit dengan CI gagal tidak pernah di-deploy.
# Log: journalctl -u tempa-deploy -f
set -euo pipefail

REPO_DIR="${REPO_DIR:-/opt/tempa}"
BRANCH="${BRANCH:-main}"
API="https://api.github.com/repos/nabil-boernama/Tempa"
STATE_DIR="${STATE_DIR:-$HOME/.tempa-deploy}"
COMPOSE=(docker compose -f "$REPO_DIR/deploy/docker-compose.prod.yml")

mkdir -p "$STATE_DIR"
exec 9>"$STATE_DIR/lock"
flock -n 9 || exit 0  # deploy sebelumnya masih berjalan

cd "$REPO_DIR"
remote="$(git ls-remote origin "refs/heads/$BRANCH" | cut -f1)"
current="$(git rev-parse HEAD)"
[[ -n "$remote" && "$remote" != "$current" ]] || exit 0
[[ "$(cat "$STATE_DIR/rejected" 2>/dev/null)" == "$remote" ]] && exit 0

ci="$(curl -fsS --max-time 20 -H "Accept: application/vnd.github+json" \
  "$API/commits/$remote/check-runs?per_page=100" | python3 -c '
import json, sys
# Hanya job yang menguji aplikasi; GitHub Pages tidak menahan deploy.
required = ("Backend (lint + test)", "Frontend (lint + build)")
runs = {r["name"]: r for r in json.load(sys.stdin)["check_runs"]}
if any(name not in runs or runs[name]["status"] != "completed" for name in required):
    print("pending")
else:
    failed = [n for n in required if runs[n]["conclusion"] != "success"]
    print("failure " + ",".join(failed) if failed else "success")
')" || { echo "Gagal membaca status CI untuk ${remote:0:7}; coba lagi nanti."; exit 0; }

case "$ci" in
  pending) echo "CI ${remote:0:7} belum selesai; menunggu."; exit 0 ;;
  failure*)
    echo "CI ${remote:0:7} gagal (${ci#failure }); tidak di-deploy."
    echo "$remote" >"$STATE_DIR/rejected"
    exit 0 ;;
esac

echo "Deploy ${current:0:7} -> ${remote:0:7}"
git fetch -q origin "$BRANCH"
# Hanya fast-forward: tidak pernah menimpa perubahan lokal. deploy/.env tidak dilacak git.
if ! git merge -q --ff-only "origin/$BRANCH"; then
  echo "Checkout VM tidak bisa fast-forward ke origin/$BRANCH; deploy dibatalkan, perlu dicek manual."
  exit 1
fi

if ! "${COMPOSE[@]}" up -d --build --remove-orphans; then
  echo "Build/start gagal untuk ${remote:0:7}; container lama tetap dipakai jika masih berjalan."
  exit 1
fi

domain="$(grep -E '^DOMAIN=' "$REPO_DIR/deploy/.env" | cut -d= -f2)"
for _ in $(seq 1 30); do
  if curl -fsS --max-time 5 "https://$domain/api/health" >/dev/null 2>&1; then
    echo "Deploy ${remote:0:7} sehat."
    docker image prune -f >/dev/null  # disk VM hanya 32 GiB
    exit 0
  fi
  sleep 3
done
echo "Deploy ${remote:0:7} selesai tetapi /api/health tidak merespons."
exit 1
