"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { fetchProfile, type Profile } from "@/lib/profile";
import { isAdmin } from "@/lib/admin";
import {
  errorText,
  formatDate,
  getCv,
  listCvs,
  listJobs,
  listMyJobs,
  normalizeSkill,
  pruneStoredMatches,
  skillAnalysisHref,
  type CuratedJob,
  type CvDetails,
  type CvSummary,
  type StoredMatch,
} from "@/lib/jobs";
import { EmailVerificationNotice } from "@/components/auth-email/email-verification-notice";
import { logout, useSession } from "@/lib/session";
import "./dashboard-data.css";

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
            <span className="dashboard-match-badge">{score}% Match</span>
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
            Deadline: {formatDate(job.application_deadline)}
          </span>

          <Link
            href={`/job-vacancies/${encodeURIComponent(job.id)}`}
            className="dashboard-details-link"
          >
            View Details →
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
  analyses: number;
};

export default function DashboardPage() {
  const session = useSession();
  const [profileName, setProfileName] = useState<string | null>(null);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [overviewError, setOverviewError] = useState("");

  useEffect(() => {
    if (!session) return;
    let active = true;
    async function load(token: string, accountId: string) {
      const [profile, cvs, openJobs, mine] = await Promise.all([
        fetchProfile(token),
        listCvs(token),
        listJobs(false),
        listMyJobs(token),
      ]);
      const latest = cvs.find((cv) => cv.confirmed);
      const confirmed = latest ? await getCv(token, latest.id) : null;
      const matches = pruneStoredMatches(accountId, new Set(mine.map((job) => job.id)));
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
          analyses: matches.length,
        },
      };
    }
    load(session.token, session.account.id)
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
      <aside className="dashboard-sidebar">
        <Link href="/" className="dashboard-brand">
          <strong>TEMPA.</strong>
          <span>Career Preparation Platform</span>
        </Link>

        <nav
          className="dashboard-navigation"
          aria-label="Main navigation"
        >
          {navigation.map((item) => (
            <Link
              href={item.href}
              key={item.label}
              className={
                item.label === "Dashboard" ? "active" : ""
              }
              aria-current={
                item.label === "Dashboard" ? "page" : undefined
              }
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="dashboard-sidebar-bottom">
          {isAdmin(session.account.role) ? (
            <Link href="/admin">
              <Icon name="settings" />
              <span>Panel Admin</span>
            </Link>
          ) : null}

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

      <section className="dashboard-main">
        <EmailVerificationNotice session={session} />
        <header className="dashboard-welcome-card">
          <h1>
            Good morning, {firstName} <span>👋🏻</span>
          </h1>
          <p>
            Ready to take the next step in your career journey?
          </p>
        </header>

        <section
          className="dashboard-progress-grid"
          aria-label="Career overview"
        >
          <ProgressCard
            title="CV Completion"
            percentage={completion}
            label="Completed"
            description={
              overview ? (
                <>
                  <p>
                    {doneSteps === 4
                      ? "CV kamu siap dipakai untuk analisis kecocokan."
                      : "Tiap langkah bernilai 25%."}{" "}
                    {doneSteps < 4 ? <Link href="/my-cv">Lengkapi di My CV</Link> : null}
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
            title="Skill Match"
            percentage={overview?.best ? overview.best.score : null}
            label="Best Match"
            description={
              !overview ? (
                <p>{overviewError || "Memuat hasil analisis..."}</p>
              ) : overview.best ? (
                <p>
                  Skor tertinggi dari {overview.analyses} analisis:{" "}
                  <Link href={skillAnalysisHref(overview.best.job_id)}>
                    {overview.best.title}
                  </Link>
                  .
                </p>
              ) : (
                <p>
                  Belum ada analisis kecocokan.{" "}
                  <Link href="/skill-analysis">Analisis lowongan di Skill Analysis</Link>.
                </p>
              )
            }
          />
        </section>

        <section className="dashboard-recommended">
          <div className="dashboard-section-heading">
            <h2>Recommended Jobs</h2>
            <p>
              Lowongan yang masih dibuka, diurutkan dari skill yang cocok dengan CV terkonfirmasi
              lalu tenggat terdekat.
            </p>
          </div>

          <div className="dashboard-jobs-grid">
            {!overview ? (
              <p className="db-empty">{overviewError || "Memuat lowongan..."}</p>
            ) : overview.recommendations.length > 0 ? (
              overview.recommendations.map((item) => (
                <JobCard key={item.job.id} item={item} />
              ))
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
            <h2>Interview Preparation</h2>
            <p>
              Practice your interview skills and get ready for your next opportunity.
            </p>
          </div>

          <article className="dashboard-interview-card">
            <div className="dashboard-interview-main">
              <div className="dashboard-interview-icon">
                <Icon name="interview" />
                <Icon name="mic" />
              </div>

              <div>
                <div className="dashboard-interview-title">
                  <h3>Ready for your next interview?</h3>
                  <span>AI-powered</span>
                </div>

                <p>
                  Practice with AI-powered mock interviews and improve your confidence.
                </p>
              </div>
            </div>

            <div className="dashboard-interview-footer">
              <p>Practice anytime at your own pace.</p>

              <Link
                href="/mock-interview"
                className="dashboard-start-button"
              >
                Start Mock Interview
              </Link>
            </div>
          </article>
        </section>
      </section>
    </main>
  );
}