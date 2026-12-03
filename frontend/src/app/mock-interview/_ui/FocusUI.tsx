"use client";

// Layar fokus Mock Interview (Figma 16A Persiapan, 16B Sesi Rekam, 16C Hasil): tanpa sidebar,
// header putih dengan logo kotak, isi di latar #f5f7ff.

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { ASPECT_ORDER, type AspectKey, type SessionDetails, type Turn } from "@/lib/interview";
import "../interview-focus.css";

export function FocusShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="ivf-page">
      <header className="ivf-header">
        <div className="ivf-brand">
          <span className="ivf-brand-tile" aria-hidden="true">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/interview/brand-tile.svg" alt="" width={36} height={36} />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ivf-brand-bars" src="/interview/brand-bars.svg" alt="" width={18.4} height={16.4} />
          </span>
          <div>
            <strong>{title}</strong>
            {subtitle && <span>{subtitle}</span>}
          </div>
        </div>
        {actions && <div className="ivf-header-actions">{actions}</div>}
      </header>
      {children}
    </main>
  );
}

export function MicrophoneIcon({ size = 102 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/interview/microphone.svg" alt="" width={size} height={size} />;
}

export function CheckItem({ children }: { children: ReactNode }) {
  return (
    <li className="ivf-check">
      <span className="ivf-check-icon" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/interview/check-circle.svg" alt="" width={20} height={20} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="ivf-check-mark" src="/interview/check-mark.svg" alt="" width={10.8} height={7.8} />
      </span>
      {children}
    </li>
  );
}

// Tinggi batang sesuai Figma; dua batang terakhir berwarna muda.
const BAR_HEIGHTS = [12, 23, 34, 21, 30, 18, 11];

/**
 * Batang gelombang suara. Tanpa `stream` tampil diam seperti di desain; dengan `stream`
 * tingginya mengikuti volume mikrofon. `onVoice` dipanggil sekali saat suara pertama terdengar.
 */
export function VoiceBars({
  stream,
  onVoice,
}: {
  stream: MediaStream | null;
  onVoice?: () => void;
}) {
  const barsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const heard = useEffectEvent(() => onVoice?.());

  useEffect(() => {
    if (!stream) return;
    const AudioContextClass =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    const source = context.createMediaStreamSource(stream);
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const bars = barsRef.current;
    let frame = 0;
    let voiced = false;

    const tick = () => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) {
        const value = (sample - 128) / 128;
        sum += value * value;
      }
      const level = Math.min(1, Math.sqrt(sum / samples.length) * 6);
      if (!voiced && level > 0.25) {
        voiced = true;
        heard();
      }
      bars.forEach((bar, index) => {
        if (!bar) return;
        const wobble = 0.75 + 0.25 * Math.sin(performance.now() / 120 + index * 1.7);
        bar.style.transform = `scaleY(${0.45 + 0.55 * Math.min(1, level * 1.5) * wobble})`;
      });
      frame = requestAnimationFrame(tick);
    };
    tick();

    return () => {
      cancelAnimationFrame(frame);
      source.disconnect();
      void context.close();
      bars.forEach((bar) => bar?.style.removeProperty("transform"));
    };
  }, [stream]);

  return (
    <div className="ivf-bars" aria-hidden="true">
      {BAR_HEIGHTS.map((height, index) => (
        <span
          key={index}
          ref={(element) => {
            barsRef.current[index] = element;
          }}
          className={index >= 5 ? "light" : ""}
          style={{ height }}
        />
      ))}
    </div>
  );
}

/** Detik sejak `startedAt` (ms epoch), diperbarui tiap setengah detik; 0 bila null. */
export function useElapsed(startedAt: number | null): number {
  const [now, setNow] = useState(0);

  useEffect(() => {
    if (startedAt === null) return;
    const tick = () => setNow(Date.now());
    const timer = setInterval(tick, 500);
    const first = setTimeout(tick, 0);
    return () => {
      clearInterval(timer);
      clearTimeout(first);
    };
  }, [startedAt]);

  return startedAt === null ? 0 : Math.max(0, Math.floor((now - startedAt) / 1000));
}

export function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

/** Progres 8 segmen: terjawab penuh, pertanyaan aktif terisi sebagian. */
export function QuestionProgress({ total, answered }: { total: number; answered: number }) {
  return (
    <ol className="ivf-progress" aria-label={`${answered} dari ${total} pertanyaan terjawab`}>
      {Array.from({ length: total }, (_, index) => (
        <li
          key={index}
          className={index < answered ? "done" : index === answered ? "current" : ""}
        />
      ))}
    </ol>
  );
}

// ---------- 16C Hasil ----------

const RESULT_LABELS: Record<AspectKey, string> = {
  structure: "Struktur jawaban",
  relevance: "Relevansi",
  technical_depth: "Kedalaman teknis",
  measurable_results: "Hasil terukur",
  fluency: "Kelancaran bicara",
};

const decimal = new Intl.NumberFormat("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function aspectFeedback(aspect: AspectKey, answers: Turn[], pick: "best" | "worst") {
  let chosen: { score: number; feedback: string } | null = null;
  for (const answer of answers) {
    const value = answer.evaluation.aspects[aspect];
    if (!value) continue;
    if (
      chosen === null ||
      (pick === "best" ? value.score > chosen.score : value.score < chosen.score)
    ) {
      chosen = value;
    }
  }
  return chosen?.feedback ?? null;
}

function joinLabels(keys: AspectKey[]): string {
  const labels = keys.map((key) => RESULT_LABELS[key].toLowerCase());
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} dan ${labels[labels.length - 1]}`;
}

export function ResultView({
  session,
  organization,
  onPracticeAgain,
}: {
  session: SessionDetails;
  organization: string;
  onPracticeAgain: () => void;
}) {
  const report = session.report_card;
  const [index, setIndex] = useState(0);
  if (!report) return null;

  const answers = session.answers;
  const averages = report.aspect_averages;
  const scored = ASPECT_ORDER.filter((key) => averages[key] !== undefined);
  const strongest = [...report.strengths].sort((a, b) => (averages[b] ?? 0) - (averages[a] ?? 0));
  const byAverage = [...scored].sort((a, b) => (averages[a] ?? 0) - (averages[b] ?? 0));
  const weakest = byAverage[0];
  const best = strongest[0] ?? byAverage[byAverage.length - 1];
  const strengthTip = best ? aspectFeedback(best, answers, "best") : null;
  const focusKey = report.focus_areas.length > 0 ? report.focus_areas[0] : weakest;
  const focusTip = focusKey ? aspectFeedback(focusKey, answers, "worst") : null;
  const turn = answers[Math.min(index, answers.length - 1)];

  return (
    <FocusShell
      title="Hasil Mock Interview"
      actions={
        <Link href="/interview-history" className="ivf-ghost">
          Lihat Interview History
        </Link>
      }
    >
      <div className="ivf-result">
        <div className="ivf-result-head">
          <div>
            <span className="ivf-eyebrow">Wawancara selesai</span>
            <h1>Hasil Mock Interview</h1>
            <p>{[session.job_title, organization].filter(Boolean).join(" · ")}</p>
          </div>
          <button type="button" className="ivf-primary" onClick={onPracticeAgain}>
            Latihan Lagi
          </button>
        </div>

        <div className="ivf-result-top">
          <section className="ivf-card ivf-summary">
            <h2>Skor keseluruhan</h2>
            <p className="ivf-big-score">
              <strong>{report.overall_score}</strong>
              <span>/ 100</span>
            </p>
            <p className="ivf-summary-count">
              {answers.length} dari {session.total_questions} pertanyaan selesai
            </p>
            <p className="ivf-muted">Rata-rata skor seluruh jawaban.</p>
          </section>

          <section className="ivf-card ivf-rubric">
            <div className="ivf-card-head">
              <h2>Skor per aspek</h2>
              <span className="ivf-muted">Skala 0–4</span>
            </div>
            <ul>
              {ASPECT_ORDER.map((key) => {
                const value = averages[key];
                return (
                  <li key={key}>
                    <span>{RESULT_LABELS[key]}</span>
                    <span
                      className="ivf-meter"
                      role="meter"
                      aria-label={RESULT_LABELS[key]}
                      aria-valuemin={0}
                      aria-valuemax={4}
                      aria-valuenow={value ?? 0}
                    >
                      <span style={{ width: `${((value ?? 0) / 4) * 100}%` }} />
                    </span>
                    <strong className={value === undefined ? "ivf-unscored" : ""}>
                      {value === undefined ? "Belum dinilai" : `${decimal.format(value)} / 4`}
                    </strong>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div className="ivf-result-pair">
          <section className="ivf-card">
            <h2>Kekuatan</h2>
            {strongest.length > 0 ? (
              <>
                <p>
                  Rata-rata {joinLabels(strongest)} sudah 3 atau lebih.
                </p>
                {strengthTip && <p className="ivf-muted">{strengthTip}</p>}
              </>
            ) : best ? (
              <>
                <p>
                  Belum ada aspek dengan rata-rata 3 atau lebih. Yang paling kuat sejauh ini:{" "}
                  {RESULT_LABELS[best].toLowerCase()} ({decimal.format(averages[best] ?? 0)} / 4).
                </p>
                {strengthTip && <p className="ivf-muted">{strengthTip}</p>}
              </>
            ) : (
              <p>Belum ada aspek yang dinilai.</p>
            )}
          </section>
          <section className="ivf-card">
            <h2>Fokus latihan</h2>
            {focusKey ? (
              <>
                <p>
                  {RESULT_LABELS[focusKey]} punya rata-rata terendah (
                  {decimal.format(averages[focusKey] ?? 0)} / 4).
                </p>
                {focusTip && <p className="ivf-muted">{focusTip}</p>}
              </>
            ) : (
              <p>Semua aspek sudah kuat. Pertahankan!</p>
            )}
          </section>
        </div>

        {turn && (
          <section className="ivf-card ivf-detail">
            <div className="ivf-card-head">
              <h2>Detail per pertanyaan</h2>
              <div className="ivf-pager">
                <button
                  type="button"
                  onClick={() => setIndex(Math.max(0, index - 1))}
                  disabled={index === 0}
                  aria-label="Pertanyaan sebelumnya"
                >
                  ‹
                </button>
                <span className="ivf-muted">
                  Pertanyaan {turn.number} dari {session.total_questions}
                </span>
                <button
                  type="button"
                  onClick={() => setIndex(Math.min(answers.length - 1, index + 1))}
                  disabled={index >= answers.length - 1}
                  aria-label="Pertanyaan berikutnya"
                >
                  ›
                </button>
              </div>
            </div>
            <div className="ivf-detail-question">
              <h3>
                {turn.number}. {turn.text}
              </h3>
              <strong>{turn.evaluation.score} / 100</strong>
            </div>
            <div className="ivf-detail-body">
              <div>
                <h4>Jawaban</h4>
                <p>{turn.transcript}</p>
              </div>
              <div>
                <h4>Umpan balik</h4>
                <ul>
                  {ASPECT_ORDER.map((key) => {
                    const aspect = turn.evaluation.aspects[key];
                    if (!aspect) return null;
                    return (
                      <li key={key}>
                        <strong>
                          {RESULT_LABELS[key]} ({aspect.score}/4)
                        </strong>{" "}
                        — {aspect.feedback}
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </section>
        )}
      </div>
    </FocusShell>
  );
}
