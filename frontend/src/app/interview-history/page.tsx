"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  errorText,
  fetchSession,
  fetchSessions,
  formatWib,
  isComplete,
  type SessionDetails,
  type SessionSummary,
} from "@/lib/interview";
import { useSession } from "@/lib/session";
import {
  AnswerReview,
  InterviewShell,
  ReportCardView,
  ScoreBadge,
} from "../mock-interview/_ui/InterviewUI";

type Progress = { title: string; scores: number[] };

// FR-8: perkembangan skor antar sesi yang selesai untuk posisi yang sama, urut waktu.
function progressByPosition(sessions: SessionSummary[]): Progress[] {
  const groups = new Map<string, Progress>();
  for (const item of [...sessions].reverse()) {
    if (item.overall_score === null) continue;
    const key = item.job_title.trim().toLocaleLowerCase("id-ID");
    const group = groups.get(key) ?? { title: item.job_title, scores: [] };
    group.scores.push(item.overall_score);
    groups.set(key, group);
  }
  return [...groups.values()].filter((group) => group.scores.length > 1);
}

function SessionDetailView({
  detail,
  onBack,
}: {
  detail: SessionDetails;
  onBack: () => void;
}) {
  return (
    <div className="iv-stack">
      <div className="iv-session-head">
        <div>
          <button type="button" className="iv-link-button" onClick={onBack}>
            ← Kembali ke riwayat
          </button>
          <h2>{detail.job_title}</h2>
          <span className="iv-muted">{formatWib(detail.created_at)}</span>
        </div>
        {!isComplete(detail) && (
          <Link href={`/mock-interview?session=${detail.id}`} className="iv-primary">
            Lanjutkan sesi
          </Link>
        )}
      </div>

      {detail.report_card ? (
        <ReportCardView report={detail.report_card} answers={detail.answers} />
      ) : (
        <p className="iv-note">
          Sesi ini belum selesai ({detail.answered}/{detail.total_questions} dijawab). Report
          card muncul setelah 8 pertanyaan terjawab.
        </p>
      )}
      {detail.answers.length > 0 ? (
        <AnswerReview answers={detail.answers} />
      ) : (
        <p className="iv-muted">Belum ada pertanyaan yang dijawab.</p>
      )}
    </div>
  );
}

export default function InterviewHistoryPage() {
  const auth = useSession();
  const token = auth?.token ?? null;
  const [sessions, setSessions] = useState<SessionSummary[] | null>(null);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState<SessionDetails | null>(null);
  const [opening, setOpening] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetchSessions(token)
      .then((list) => active && setSessions(list))
      .catch((err) => active && setError(errorText(err, "Riwayat gagal dimuat.")));
    return () => {
      active = false;
    };
  }, [token]);

  async function open(id: string) {
    if (!token) return;
    setOpening(id);
    setError("");
    try {
      setDetail(await fetchSession(token, id));
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(errorText(err, "Sesi gagal dimuat."));
    } finally {
      setOpening(null);
    }
  }

  if (!auth) return null;

  const progress = sessions ? progressByPosition(sessions) : [];

  return (
    <InterviewShell
      active="Interview History"
      title="Interview History"
      subtitle="Tinjau sesi gladi sebelumnya dan pantau perkembangan skormu."
    >
      {error && (
        <p className="iv-error" role="alert">
          {error}
        </p>
      )}

      {detail ? (
        <SessionDetailView detail={detail} onBack={() => setDetail(null)} />
      ) : sessions === null ? (
        !error && <p className="iv-muted">Memuat riwayat…</p>
      ) : sessions.length === 0 ? (
        <article className="iv-card iv-empty">
          <h2>Belum ada sesi gladi</h2>
          <p className="iv-muted">Mulai sesi pertamamu untuk melihat report card di sini.</p>
          <Link href="/mock-interview" className="iv-primary">
            Mulai Mock Interview
          </Link>
        </article>
      ) : (
        <div className="iv-stack">
          {progress.length > 0 && (
            <article className="iv-card">
              <h2>Perkembangan Skor</h2>
              <ul className="iv-progress-list">
                {progress.map((group) => (
                  <li key={group.title}>
                    <strong>{group.title}</strong>
                    <span>
                      {group.scores.join(" → ")}
                      {(() => {
                        const delta = group.scores.at(-1)! - group.scores[0];
                        return (
                          <em className={delta >= 0 ? "up" : "down"}>
                            {delta >= 0 ? `+${delta}` : delta}
                          </em>
                        );
                      })()}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          )}

          <ul className="iv-history">
            {sessions.map((item) => (
              <li key={item.id} className="iv-card iv-history-item">
                <div className="iv-history-main">
                  <strong>{item.job_title}</strong>
                  <span className="iv-muted">
                    {formatWib(item.created_at)} · {item.answered}/{item.total_questions}{" "}
                    dijawab
                  </span>
                </div>
                <span
                  className={`iv-status ${isComplete(item) ? "iv-status-completed" : "iv-status-in_progress"}`}
                >
                  {isComplete(item) ? "Selesai" : "Berlangsung"}
                </span>
                {item.overall_score !== null ? (
                  <ScoreBadge score={item.overall_score} />
                ) : (
                  <span className="iv-muted iv-history-score">—</span>
                )}
                <button
                  type="button"
                  className="iv-secondary"
                  onClick={() => open(item.id)}
                  disabled={opening !== null}
                >
                  {opening === item.id ? "Membuka…" : "Lihat"}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </InterviewShell>
  );
}
