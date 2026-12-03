"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import {
  ASPECT_LABELS,
  ASPECT_ORDER,
  type AnswerEvaluation,
  type AspectKey,
  type ReportCard,
  type Turn,
} from "@/lib/interview";
import { logout } from "@/lib/session";
import "../interview.css";

type IconName =
  | "dashboard"
  | "profile"
  | "file"
  | "briefcase"
  | "saved"
  | "chart"
  | "interview"
  | "history"
  | "settings"
  | "logout";

export function Icon({ name }: { name: IconName }) {
  const icons: Record<IconName, ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
      </>
    ),
    profile: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c.6-4 3.4-6 8-6s7.4 2 8 6" />
      </>
    ),
    file: (
      <>
        <path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v6h5M8 13h8M8 17h6" />
      </>
    ),
    briefcase: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
      </>
    ),
    saved: (
      <>
        <path d="M6 3h12a2 2 0 0 1 2 2v16l-8-5-8 5V5a2 2 0 0 1 2-2Z" />
        <path d="m9 10 2 2 4-4" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18" />
        <path d="m7 14 4-4 3 3 6-7M16 6h4v4" />
      </>
    ),
    interview: (
      <>
        <path d="M4 5h13a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H9l-5 3V5Z" />
        <path d="M8 10h8M8 14h5" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19 13.5a7 7 0 0 0 0-3l2-1.5-2-3.5-2.3 1a8 8 0 0 0-2.5-1.4L14 2h-4l-.4 3.1A8 8 0 0 0 7 6.5l-2.3-1-2 3.5 2 1.5a7 7 0 0 0 0 3l-2 1.5 2 3.5 2.3-1a8 8 0 0 0 2.5 1.4L10 22h4l.4-3.1a8 8 0 0 0 2.5-1.4l2.3 1 2-3.5Z" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
      </>
    ),
  };

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" as const },
  { label: "My Profile", href: "/my-profile", icon: "profile" as const },
  { label: "My CV", href: "/my-cv", icon: "file" as const },
  { label: "Job Vacancies", href: "/job-vacancies", icon: "briefcase" as const },
  { label: "My Jobs", href: "/my-jobs", icon: "saved" as const },
  { label: "Skill Analysis", href: "/skill-analysis", icon: "chart" as const },
  { label: "Mock Interview", href: "/mock-interview", icon: "interview" as const },
  { label: "Interview History", href: "/interview-history", icon: "history" as const },
];

export function InterviewShell({
  active,
  title,
  subtitle,
  children,
}: {
  active: "Mock Interview" | "Interview History";
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link href="/" className="dashboard-brand">
          <strong>TEMPA.</strong>
          <span>Career Preparation Platform</span>
        </Link>

        <nav className="dashboard-navigation" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link
              href={item.href}
              key={item.label}
              className={item.label === active ? "active" : ""}
              aria-current={item.label === active ? "page" : undefined}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="dashboard-sidebar-bottom">
          <Link href="/settings">
            <Icon name="settings" />
            <span>Settings</span>
          </Link>
          <Link href="/login" onClick={logout}>
            <Icon name="logout" />
            <span>Logout</span>
          </Link>
        </div>
      </aside>

      <section className="dashboard-main iv-main">
        <header className="iv-heading">
          <h1>{title}</h1>
          <p>{subtitle}</p>
        </header>
        {children}
      </section>
    </main>
  );
}

function scoreTone(score: number): "high" | "mid" | "low" {
  if (score >= 75) return "high";
  if (score >= 50) return "mid";
  return "low";
}

export function ScoreBadge({ score, large = false }: { score: number; large?: boolean }) {
  return (
    <span className={`iv-score iv-score-${scoreTone(score)}${large ? " iv-score-large" : ""}`}>
      {score}
      <small>/100</small>
    </span>
  );
}

function AspectBar({ label, value }: { label: string; value: number | null }) {
  return (
    <div className="iv-bar">
      <div className="iv-bar-label">
        <span>{label}</span>
        <strong>{value === null ? "Tidak dinilai" : `${value.toFixed(1)} / 4`}</strong>
      </div>
      <div
        className="iv-bar-track"
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={4}
        aria-valuenow={value ?? 0}
      >
        <span style={{ width: `${((value ?? 0) / 4) * 100}%` }} />
      </div>
    </div>
  );
}

export function AnswerFeedback({ evaluation }: { evaluation: AnswerEvaluation }) {
  return (
    <div className="iv-feedback">
      <div className="iv-feedback-head">
        <ScoreBadge score={evaluation.score} />
        <p>
          Dinilai dari {evaluation.assessed_aspects} aspek
          {evaluation.aspects.fluency === null &&
            " (kelancaran hanya dinilai bila ada observasi penyampaian suara)"}
          .
        </p>
      </div>
      <ul className="iv-aspect-list">
        {ASPECT_ORDER.map((key) => {
          const aspect = evaluation.aspects[key];
          if (!aspect) return null;
          return (
            <li key={key}>
              <div className="iv-aspect-title">
                <span>{ASPECT_LABELS[key]}</span>
                <strong>{aspect.score} / 4</strong>
              </div>
              <p>{aspect.feedback}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// Saran untuk fokus perbaikan diambil dari umpan balik jawaban dengan skor terendah
// pada aspek tersebut, supaya tetap berdasar penilaian yang tersimpan.
function weakestFeedback(aspect: AspectKey, answers: Turn[]): string | null {
  let pick: { score: number; feedback: string } | null = null;
  for (const answer of answers) {
    const value = answer.evaluation.aspects[aspect];
    if (value && (pick === null || value.score < pick.score)) pick = value;
  }
  return pick?.feedback ?? null;
}

export function ReportCardView({ report, answers }: { report: ReportCard; answers: Turn[] }) {
  const average = (aspect: AspectKey) => report.aspect_averages[aspect] ?? null;
  return (
    <article className="iv-card iv-report">
      <div className="iv-report-top">
        <div>
          <h2>Report Card</h2>
          <p>Rata-rata skor {answers.length} jawaban, rubrik 5 aspek (skala 0–4)</p>
        </div>
        <ScoreBadge score={report.overall_score} large />
      </div>

      <div className="iv-report-bars">
        {ASPECT_ORDER.map((key) => (
          <AspectBar key={key} label={ASPECT_LABELS[key]} value={average(key)} />
        ))}
      </div>

      <div className="iv-report-lists">
        <section>
          <h3>Kekuatan</h3>
          {report.strengths.length > 0 ? (
            <ul>
              {report.strengths.map((key) => (
                <li key={key}>
                  <strong>{ASPECT_LABELS[key] ?? key}</strong> — rata-rata{" "}
                  {average(key)?.toFixed(1)} / 4
                </li>
              ))}
            </ul>
          ) : (
            <p className="iv-muted">Belum ada aspek dengan rata-rata 3 atau lebih.</p>
          )}
        </section>
        <section>
          <h3>Fokus Perbaikan</h3>
          {report.focus_areas.length > 0 ? (
            <ul>
              {report.focus_areas.map((key) => {
                const tip = weakestFeedback(key, answers);
                return (
                  <li key={key}>
                    <strong>{ASPECT_LABELS[key] ?? key}</strong> — rata-rata{" "}
                    {average(key)?.toFixed(1)} / 4
                    {tip && <span className="iv-tip">{tip}</span>}
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="iv-muted">Semua aspek sudah di rata-rata 3 atau lebih. Pertahankan!</p>
          )}
        </section>
      </div>
    </article>
  );
}

export function AnswerReview({ answers }: { answers: Turn[] }) {
  return (
    <section className="iv-review">
      <h2>Feedback per Pertanyaan</h2>
      {answers.map((answer) => (
        <details key={answer.number} className="iv-card iv-review-item">
          <summary>
            <span className="iv-review-number">{answer.number}</span>
            <span className="iv-review-question">{answer.text}</span>
            <ScoreBadge score={answer.evaluation.score} />
          </summary>
          <div className="iv-review-body">
            <h4>Jawabanmu</h4>
            <p className="iv-transcript">{answer.transcript}</p>
            <AnswerFeedback evaluation={answer.evaluation} />
          </div>
        </details>
      ))}
    </section>
  );
}
