"use client";

// Riwayat Wawancara (Figma 17). Memakai pola tab, cari, urutkan, dan kartu yang sama dengan
// Daftar Lowonganku (kelas my-jobs-* di globals.css).

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  errorText,
  fetchSessions,
  formatDateWib,
  isComplete,
  type SessionSummary,
} from "@/lib/interview";
import { initialOf, jobTags } from "@/lib/jobs";
import { useSession } from "@/lib/session";
import { Icon, InterviewShell } from "../mock-interview/_ui/InterviewUI";

type Tab = "all" | "completed";
type Sort = "newest" | "oldest" | "score";

function positionKey(title: string): string {
  return title.trim().toLocaleLowerCase("id-ID");
}

// FR-8: bandingkan tiap sesi selesai dengan sesi selesai sebelumnya untuk posisi yang sama.
function progressNotes(sessions: SessionSummary[]): Map<string, string> {
  const notes = new Map<string, string>();
  const previous = new Map<string, number>();
  const oldestFirst = [...sessions].sort((a, b) => a.created_at.localeCompare(b.created_at));
  for (const item of oldestFirst) {
    if (item.overall_score === null) {
      notes.set(item.id, "Sesi belum selesai. Lanjutkan untuk melihat report card.");
      continue;
    }
    const key = positionKey(item.job_title);
    const before = previous.get(key);
    const score = item.overall_score;
    if (before === undefined) {
      notes.set(item.id, "Sesi selesai pertama untuk posisi ini.");
    } else if (score > before) {
      notes.set(item.id, `Skor naik ${score - before} poin dari sesi sebelumnya (${before} → ${score}).`);
    } else if (score < before) {
      notes.set(item.id, `Skor turun ${before - score} poin dari sesi sebelumnya (${before} → ${score}).`);
    } else {
      notes.set(item.id, `Skor sama dengan sesi sebelumnya untuk posisi ini (${score}).`);
    }
    previous.set(key, score);
  }
  return notes;
}

export default function InterviewHistoryPage() {
  const auth = useSession();
  const token = auth?.token ?? null;
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [tab, setTab] = useState<Tab>("all");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("newest");

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetchSessions(token)
      .then((list) => {
        if (!active) return;
        setSessions(list);
        setError("");
      })
      .catch((err) => active && setError(errorText(err, "Riwayat gagal dimuat.")));
    return () => {
      active = false;
    };
  }, [token, reload]);

  const notes = useMemo(() => progressNotes(sessions ?? []), [sessions]);
  const completedCount = sessions?.filter(isComplete).length ?? 0;

  const visible = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return (sessions ?? [])
      .filter((item) => tab === "all" || isComplete(item))
      .filter(
        (item) =>
          !query ||
          `${item.job_title} ${item.organization}`.toLocaleLowerCase("id-ID").includes(query),
      )
      .sort((a, b) => {
        if (sort === "score") return (b.overall_score ?? -1) - (a.overall_score ?? -1);
        const order = a.created_at.localeCompare(b.created_at);
        return sort === "oldest" ? order : -order;
      });
  }, [sessions, tab, search, sort]);

  if (!auth) return null;

  return (
    <InterviewShell
      active="Interview History"
      role={auth.account.role}
      title="Riwayat Wawancara"
      subtitle="Lihat riwayat latihan wawancara dan hasil evaluasimu."
      actions={
        <Link href="/mock-interview" className="my-jobs-add-button">
          <Icon name="plus" size={24} />
          Wawancara Baru
        </Link>
      }
    >
      <div className="my-jobs-tabs">
        <button
          type="button"
          className={tab === "all" ? "active" : ""}
          onClick={() => setTab("all")}
          aria-pressed={tab === "all"}
        >
          <Icon name="saved" size={24} />
          <span>Semua Sesi</span>
          <span className="my-jobs-count">{sessions?.length ?? 0}</span>
        </button>
        <button
          type="button"
          className={tab === "completed" ? "active" : ""}
          onClick={() => setTab("completed")}
          aria-pressed={tab === "completed"}
        >
          <Icon name="briefcase" size={24} />
          <span>Selesai</span>
          <span className="my-jobs-count">{completedCount}</span>
        </button>
      </div>

      <div className="my-jobs-toolbar">
        <label className="my-jobs-search">
          <Icon name="search" size={24} />
          <input
            type="search"
            placeholder="Cari berdasarkan posisi atau perusahaan..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="my-jobs-sort">
          <span className="iv-sr-only">Urutkan sesi</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="newest">Urutkan: Terbaru</option>
            <option value="oldest">Urutkan: Terlama</option>
            <option value="score">Urutkan: Skor Tertinggi</option>
          </select>
        </label>
      </div>

      <div className="my-jobs-list">
        {error ? (
          <div className="my-jobs-empty">
            <Icon name="history" size={32} />
            <h2>Riwayat gagal dimuat</h2>
            <p>{error}</p>
            <button type="button" onClick={() => setReload((value) => value + 1)}>
              Coba lagi
            </button>
          </div>
        ) : sessions === null ? (
          <div className="my-jobs-empty" aria-busy="true">
            <p>Memuat riwayat...</p>
          </div>
        ) : visible.length > 0 ? (
          visible.map((item) => {
            const done = isComplete(item);
            return (
              <article className="my-job-card" key={item.id}>
                <div className="my-job-logo">
                  {item.organization ? (
                    initialOf(item.organization)
                  ) : (
                    <Icon name="interview" size={24} />
                  )}
                </div>
                <div className="my-job-content">
                  <div className="my-job-heading">
                    <div>
                      <h2>{item.job_title}</h2>
                      <p>{item.organization || "Simulasi wawancara · Bahasa Indonesia"}</p>
                    </div>
                    {item.overall_score !== null ? (
                      <span className="my-job-match">{item.overall_score}/100</span>
                    ) : (
                      <span className="my-job-match iv-history-pending">
                        {item.answered}/{item.total_questions} dijawab
                      </span>
                    )}
                  </div>
                  <div className="my-job-tags">
                    <span>{done ? "Selesai" : "Belum selesai"}</span>
                    {jobTags(item).map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                    <span>{item.total_questions} pertanyaan</span>
                  </div>
                  <p className="my-job-description iv-clamp">{notes.get(item.id)}</p>
                  <div className="my-job-footer">
                    <span>
                      <Icon name="calendar" size={19} />
                      {formatDateWib(item.created_at)}
                    </span>
                    <Link href={`/mock-interview?session=${encodeURIComponent(item.id)}`}>
                      {done ? "Lihat Hasil" : "Lanjutkan Sesi"} <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })
        ) : (
          <div className="my-jobs-empty">
            <Icon name="history" size={32} />
            <h2>{search ? "Tidak ada sesi ditemukan" : "Belum ada sesi gladi"}</h2>
            <p>
              {search
                ? "Coba gunakan kata kunci pencarian yang berbeda."
                : tab === "completed"
                  ? "Sesi yang sudah menjawab 8 pertanyaan akan muncul di sini."
                  : "Mulai sesi pertamamu untuk melihat hasil evaluasi di sini."}
            </p>
            {search ? (
              <button type="button" onClick={() => setSearch("")}>
                Hapus pencarian
              </button>
            ) : (
              <Link href="/mock-interview" className="iv-empty-link">
                Mulai Simulasi Wawancara
              </Link>
            )}
          </div>
        )}
      </div>
    </InterviewShell>
  );
}
