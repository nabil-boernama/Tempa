"use client";

import { useEffect, useState } from "react";
import type { Role } from "@/lib/auth";
import { ROLE_LABELS, errorText, listAuditLogs, type AuditEntry } from "@/lib/admin";

const PAGE_SIZE = 25;
type Category = "" | "job" | "user";

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "", label: "Semua" },
  { value: "job", label: "Lowongan" },
  { value: "user", label: "Role" },
];

const ACTION_LABELS: Record<string, string> = {
  "job.create": "Menambah lowongan",
  "job.update": "Mengedit lowongan",
  "job.activate": "Mengaktifkan lowongan",
  "job.deactivate": "Menonaktifkan lowongan",
  "user.role_change": "Mengubah role",
  "job_report.resolve": "Menyelesaikan laporan lowongan",
  "job_report.reopen": "Membuka lagi laporan lowongan",
};

const FIELD_LABELS: Record<string, string> = {
  title: "judul",
  organization: "organisasi",
  unit: "unit",
  location: "lokasi",
  description: "deskripsi",
  skill_tags: "skill",
  skill_basis: "sumber skill",
  application_opens: "dibuka",
  application_deadline: "tenggat",
  source_url: "URL sumber",
  verified_on: "diverifikasi",
  active: "tampil di katalog",
};

function roleLabel(value: unknown) {
  return ROLE_LABELS[value as Role] ?? String(value);
}

function show(value: unknown) {
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "ya" : "tidak";
  const text = String(value ?? "");
  return text.length > 60 ? `${text.slice(0, 60)}…` : text;
}

function describe(entry: AuditEntry) {
  const d = entry.details;
  if (entry.action === "user.role_change") {
    return `${d.email}: ${roleLabel(d.from)} → ${roleLabel(d.to)}`;
  }
  const title = `"${d.title ?? entry.target_id}"`;
  if (entry.action === "job.update" && d.changes && typeof d.changes === "object") {
    const changes = Object.entries(d.changes as Record<string, { from: unknown; to: unknown }>)
      .map(([field, c]) => `${FIELD_LABELS[field] ?? field}: ${show(c.from)} → ${show(c.to)}`)
      .join("; ");
    return `${title} (${changes})`;
  }
  return title;
}

function formatTime(value: string) {
  // SQLite menyimpan waktu UTC tanpa zona; tanpa "Z" browser akan menganggapnya waktu lokal.
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(" ", "T")}Z`;
  return new Date(iso).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function AuditPanel({ token }: { token: string }) {
  const [category, setCategory] = useState<Category>("");
  const [offset, setOffset] = useState(0);
  const [page, setPage] = useState<{ items: AuditEntry[]; total: number } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    listAuditLogs(token, category, PAGE_SIZE, offset)
      .then((result) => {
        if (!active) return;
        setPage(result);
        setError("");
      })
      .catch((caught) => active && setError(errorText(caught)));
    return () => {
      active = false;
    };
  }, [token, category, offset]);

  const total = page?.total ?? 0;

  return (
    <section className="admin-card">
      <div className="admin-toolbar">
        <div>
          <h2>Audit log</h2>
          <p className="admin-muted">
            Riwayat perubahan dari panel admin dan terminal server, terbaru di atas. Log tidak bisa
            diubah atau dihapus dari panel.
          </p>
        </div>
      </div>

      <div className="admin-filters">
        <div className="admin-segment" role="group" aria-label="Filter kategori">
          {CATEGORIES.map((item) => (
            <button
              key={item.value || "all"}
              type="button"
              aria-pressed={category === item.value}
              onClick={() => {
                setCategory(item.value);
                setOffset(0);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {error ? <p className="login-message error admin-error">{error}</p> : null}
      {page === null && !error ? <p className="admin-muted admin-empty">Memuat log…</p> : null}
      {page && page.items.length === 0 ? (
        <p className="admin-muted admin-empty">Belum ada aktivitas.</p>
      ) : null}

      {page && page.items.length > 0 ? (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Waktu (WIB)</th>
                  <th>Pelaku</th>
                  <th>Aksi</th>
                  <th>Detail</th>
                </tr>
              </thead>
              <tbody>
                {page.items.map((entry) => (
                  <tr key={entry.id}>
                    <td className="admin-nowrap">{formatTime(entry.created_at)}</td>
                    <td>
                      {entry.actor_email === "cli" ? (
                        <span className="admin-muted">Terminal server</span>
                      ) : (
                        entry.actor_email
                      )}
                    </td>
                    <td className="admin-nowrap">{ACTION_LABELS[entry.action] ?? entry.action}</td>
                    <td className="admin-audit-detail">{describe(entry)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="admin-pager">
            <span className="admin-muted">
              {offset + 1}–{offset + page.items.length} dari {total}
            </span>
            <button
              type="button"
              className="admin-ghost-button"
              disabled={offset === 0}
              onClick={() => setOffset(Math.max(0, offset - PAGE_SIZE))}
            >
              Sebelumnya
            </button>
            <button
              type="button"
              className="admin-ghost-button"
              disabled={offset + PAGE_SIZE >= total}
              onClick={() => setOffset(offset + PAGE_SIZE)}
            >
              Berikutnya
            </button>
          </div>
        </>
      ) : null}
    </section>
  );
}
