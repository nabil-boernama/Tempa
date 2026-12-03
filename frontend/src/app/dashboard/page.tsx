"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { fetchProfile, type Profile } from "@/lib/profile";
import {
  errorText,
  formatDate,
  getCv,
  listCvs,
  listJobs,
  listMyJobs,
  normalizeSkill,
  matchesFromJobs,
  skillAnalysisHref,
  type CuratedJob,
  type CvDetails,
  type CvSummary,
  type StoredMatch,
} from "@/lib/jobs";
import { EmailVerificationNotice } from "@/components/auth-email/email-verification-notice";
import { useSession } from "@/lib/session";
import "./dashboard-data.css";
import { AppSidebar } from "@/components/app-shell/AppSidebar";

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
  | "logout"
  | "calendar"
  | "building"
  | "mic";

function Icon({ name }: { name: IconName }) {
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
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18M7 14h.01M11 14h.01M15 14h.01M7 17h.01M11 17h.01" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3" />
      </>
    ),
    mic: (
      <>
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6" />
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

// Kelengkapan CV yang jujur: empat langkah yang dibutuhkan matching, masing-masing 25%.
type Readiness = { label: string; done: boolean }[];

function readinessSteps(
  profile: Profile | null,
  cvs: CvSummary[],
  confirmed: CvDetails | null,
): Readiness {
  const extracted = confirmed?.extracted;
  return [
    { label: "Profil diisi", done: Boolean(profile) },
    { label: "CV diunggah", done: cvs.length > 0 },
    { label: "Hasil ekstraksi CV dikonfirmasi", done: Boolean(confirmed) },
    {
      label: "CV memuat skill serta pengalaman atau pendidikan",
      done: Boolean(
        extracted &&
        extracted.skills.length > 0 &&
        (extracted.experience.length > 0 || extracted.education.length > 0),
      ),
    },
  ];
}

type Recommendation = {
  job: CuratedJob;
  overlap: number | null;
  score: number | null;
};

// Rekomendasi tanpa memanggil AI: urut jumlah skill lowongan yang ada di CV terkonfirmasi,
// lalu tenggat terdekat. Tanpa CV terkonfirmasi, urut tenggat terdekat saja.
function recommend(
  jobs: CuratedJob[],
  confirmed: CvDetails | null,
  matches: StoredMatch[],
): Recommendation[] {
  const owned = new Set((confirmed?.extracted.skills ?? []).map(normalizeSkill));
  const scores = new Map(
    matches.filter((item) => item.catalog_id).map((item) => [item.catalog_id, item.score]),
  );
  return jobs
    .map((job) => ({
      job,
      overlap: confirmed
        ? job.skill_tags.filter((skill) => owned.has(normalizeSkill(skill))).length
        : null,
      score: scores.get(job.id) ?? null,
    }))
    .sort(
      (a, b) =>
        (b.overlap ?? 0) - (a.overlap ?? 0) ||
        a.job.application_deadline.localeCompare(b.job.application_deadline),
    )
    .slice(0, 2);
}

function ProgressCard({
  title,
  percentage,
  label,
  description,
}: {
  title: string;
  percentage: number | null;
  label: string;
  description: ReactNode;
}) {
  return (
    <article className="dashboard-progress-card">
      <h2>{title}</h2>

      <div className="dashboard-progress-value">
        <strong>{percentage === null ? "–" : `${percentage}%`}</strong>
        <span>{label}</span>
      </div>

      <div
        className="dashboard-progress-track"
        role="progressbar"
        aria-label={title}
        aria-valuenow={percentage ?? 0}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${percentage ?? 0}%` }} />
      </div>

      <div className="db-progress-description">{description}</div>
    </article>
  );
}

function JobCard({ item }: { item: Recommendation }) {
  const { job, overlap, score } = item;
  return (
    <article className="dashboard-job-card">
      <div className="dashboard-company-mark">
        <Icon name="building" />
      </div>

      <div className="dashboard-job-main">
        <div className="dashboard-job-topline">
          <div>
            <h3>{job.title}</h3>
            <p className="dashboard-company-name">{job.organization}</p>
          </div>

          {score !== null ? (
            <span className="dashboard-match-badge">{score}% Cocok</span>
          ) : overlap !== null ? (
            <span className="dashboard-match-badge">
              {overlap}/{job.skill_tags.length} skill cocok
            </span>
          ) : null}
        </div>

        <div className="dashboard-job-tags">
          <span>{job.location}</span>
          {job.unit ? <span>{job.unit}</span> : null}
        </div>

        <p className="dashboard-job-description">{job.description}</p>

        <div className="dashboard-job-footer">
          <span className="dashboard-deadline">
            <Icon name="calendar" />
            Batas waktu: {formatDate(job.application_deadline)}
          </span>

          <Link
            href={`/job-vacancies/${encodeURIComponent(job.id)}`}
            className="dashboard-details-link"
          >
            Lihat Detail →
          </Link>
        </div>
      </div>
    </article>
  );
}

type Overview = {
  steps: Readiness;
  recommendations: Recommendation[];
  best: StoredMatch | null;
  average: number | null;
  analyses: number;
};

// Sapaan sesuai jam di Jakarta (Figma: "Selamat pagi, Yuki").
function greeting(): string {
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      hour12: false,
      timeZone: "Asia/Jakarta",
    }).format(new Date()),
  );
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

export default function DashboardPage() {
  const session = useSession();
  const [profileName, setProfileName] = useState<string | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [overviewError, setOverviewError] = useState("");

  useEffect(() => {
    if (!session) return;
    let active = true;
    async function load(token: string) {
      const [profile, cvs, openJobs, mine] = await Promise.all([
        fetchProfile(token),
        listCvs(token),
        listJobs(false),
        listMyJobs(token),
      ]);
      const latest = cvs.find((cv) => cv.confirmed);
      const confirmed = latest ? await getCv(token, latest.id) : null;
      const matches = matchesFromJobs(mine);
      const best = matches.reduce<StoredMatch | null>(
        (top, item) => (top === null || item.score > top.score ? item : top),
        null,
      );
      return {
        profileName: profile?.name ?? null,
        overview: {
          steps: readinessSteps(profile, cvs, confirmed),
          recommendations: recommend(openJobs, confirmed, matches),
          best,
          average: matches.length
            ? Math.round(matches.reduce((sum, item) => sum + item.score, 0) / matches.length)
            : null,
          analyses: matches.length,
        },
      };
    }
    load(session.token)
      .then((result) => {
        if (!active) return;
        setProfileName(result.profileName);
        setOverview(result.overview);
      })
      .catch((error) => {
        if (active) setOverviewError(errorText(error));
      });
    return () => {
      active = false;
    };
  }, [session]);

  // Jangan tampilkan apa pun sebelum sesi dicek, supaya halaman tidak sempat terlihat tanpa login.
  if (!session) return null;

  const firstName =
    (profileName || session.account.full_name)?.split(" ")[0] ||
    session.account.email.split("@")[0];
  const doneSteps = overview?.steps.filter((step) => step.done).length ?? 0;
  const completion = overview ? doneSteps * 25 : null;

  return (
    <main className="dashboard-page">
      <AppSidebar active="/dashboard" role={session?.account.role} />

      <section className="dashboard-main">
        <EmailVerificationNotice session={session} />
        <header className="dashboard-welcome-card">
          <h1>
            {greeting()}, {firstName} <span>👋🏻</span>
          </h1>
          <p>Siap mengembangkan karier Anda ke tahap selanjutnya?</p>
        </header>

        <section className="dashboard-progress-grid" aria-label="Ringkasan karier">
          <ProgressCard
            title="Kelengkapan CV"
            percentage={completion}
            label="Selesai"
            description={
              overview ? (
                <>
                  <p>
                    {doneSteps === 4
                      ? "CV kamu siap dipakai untuk analisis kecocokan."
                      : "Tiap langkah bernilai 25%."}{" "}
                    {doneSteps < 4 ? <Link href="/my-cv">Lengkapi di CV Saya</Link> : null}
                  </p>
                  <ul className="db-steps">
                    {overview.steps.map((step) => (
                      <li key={step.label} className={step.done ? "done" : ""}>
                        {step.done ? "✓" : "○"} {step.label}
                      </li>
                    ))}
                  </ul>
                </>
              ) : (
                <p>{overviewError || "Memuat data CV..."}</p>
              )
            }
          />

          <ProgressCard
            title="Kecocokan Keterampilan"
            percentage={overview?.average ?? null}
            label="Rata-Rata Kecocokan"
            description={
              !overview ? (
                <p>{overviewError || "Memuat hasil analisis..."}</p>
              ) : overview.best ? (
                <p>
                  Rata-rata dari {overview.analyses} analisis. Tertinggi {overview.best.score}%:{" "}
                  <Link href={skillAnalysisHref(overview.best.job_id)}>{overview.best.title}</Link>.
                </p>
              ) : (
                <p>
                  Belum ada analisis kecocokan.{" "}
                  <Link href="/skill-analysis">Analisis lowongan di Analisa Kemampuan</Link>.
                </p>
              )
            }
          />
        </section>

        <section className="dashboard-recommended">
          <div className="dashboard-section-heading">
            <h2>Rekomendasi Lowongan</h2>
            <p>
              Peluang magang yang dipilih berdasarkan profil dan kemampuanmu: skill yang cocok
              dengan CV terkonfirmasi, lalu tenggat terdekat.
            </p>
          </div>

          <div className="dashboard-jobs-grid">
            {!overview ? (
              <p className="db-empty">{overviewError || "Memuat lowongan..."}</p>
            ) : overview.recommendations.length > 0 ? (
              overview.recommendations.map((item) => <JobCard key={item.job.id} item={item} />)
            ) : (
              <p className="db-empty">
                Belum ada lowongan yang dibuka saat ini.{" "}
                <Link href="/job-vacancies">Lihat semua lowongan</Link>
              </p>
            )}
          </div>
        </section>

        <section className="dashboard-interview-section">
          <div className="dashboard-section-heading">
            <h2>Persiapan Wawancara</h2>
            <p>Berlatihlah wawancara dan persiapkan diri untuk peluang karier berikutnya.</p>
          </div>

          <article className="dashboard-interview-card">
            <div className="dashboard-interview-main">
              <div className="dashboard-interview-icon">
                <Icon name="interview" />
                <Icon name="mic" />
              </div>

              <div>
                <div className="dashboard-interview-title">
                  <h3>Siap untuk Wawancara Berikutnya?</h3>
                  <span>Didukung AI</span>
                </div>

                <p>
                  Berlatihlah melalui simulasi wawancara berbasis AI untuk meningkatkan rasa percaya
                  dirimu.
                </p>
              </div>
            </div>

            <div className="dashboard-interview-footer">
              <p>Berlatih kapan saja sesuai dengan kecepatan belajarmu.</p>

              <Link href="/mock-interview" className="dashboard-start-button">
                Mulai Simulasi Wawancara
              </Link>
            </div>
          </article>
        </section>
      </section>
    </main>
  );
}
