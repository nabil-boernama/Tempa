"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { fetchProfile } from "@/lib/profile";
import { isAdmin } from "@/lib/admin";
import { logout, useSession } from "@/lib/session";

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

const jobs = [
  {
    title: "UI/UX Design Intern",
    company: "PT Kreatif Digital Indonesia",
    tags: ["Internship", "Yogyakarta", "Hybrid"],
    description:
      "An opportunity to develop user-centered digital products and improve your design skills.",
    deadline: "20 December 2026",
    match: 85,
    icon: "file" as const,
  },
  {
    title: "Frontend Developer Intern",
    company: "PT Teknologi Nusantara",
    tags: ["Internship", "Indonesia", "Remote"],
    description:
      "Join the team to improve your coding and design skills.",
    deadline: "30 December 2026",
    match: 78,
    icon: "building" as const,
  },
];

function ProgressCard({
  title,
  percentage,
  label,
  description,
}: {
  title: string;
  percentage: number;
  label: string;
  description: string;
}) {
  return (
    <article className="dashboard-progress-card">
      <h2>{title}</h2>

      <div className="dashboard-progress-value">
        <strong>{percentage}%</strong>
        <span>{label}</span>
      </div>

      <div
        className="dashboard-progress-track"
        role="progressbar"
        aria-label={title}
        aria-valuenow={percentage}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <span style={{ width: `${percentage}%` }} />
      </div>

      <p>{description}</p>
    </article>
  );
}

function JobCard({ job }: { job: (typeof jobs)[number] }) {
  return (
    <article className="dashboard-job-card">
      <div className="dashboard-company-mark">
        <Icon name={job.icon} />
      </div>

      <div className="dashboard-job-main">
        <div className="dashboard-job-topline">
          <div>
            <h3>{job.title}</h3>
            <p className="dashboard-company-name">{job.company}</p>
          </div>

          <span className="dashboard-match-badge">
            {job.match}% Match
          </span>
        </div>

        <div className="dashboard-job-tags">
          {job.tags.map((tag) => (
            <span key={tag}>{tag}</span>
          ))}
        </div>

        <p className="dashboard-job-description">
          {job.description}
        </p>

        <div className="dashboard-job-footer">
          <span className="dashboard-deadline">
            <Icon name="calendar" />
            Deadline: {job.deadline}
          </span>

          <Link
            href="/job-vacancies"
            className="dashboard-details-link"
          >
            View Details →
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function DashboardPage() {
  const session = useSession();
  const [profileName, setProfileName] = useState<string | null>(null);

  useEffect(() => {
    if (!session) return;
    fetchProfile(session.token)
      .then((profile) => setProfileName(profile?.name ?? null))
      .catch(() => setProfileName(null));
  }, [session]);

  // Jangan tampilkan apa pun sebelum sesi dicek, supaya halaman tidak sempat terlihat tanpa login.
  if (!session) return null;

  const firstName =
    profileName?.split(" ")[0] || session.account.email.split("@")[0];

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
            percentage={80}
            label="Completed"
            description="Your CV is almost ready. Complete the remaining sections."
          />

          <ProgressCard
            title="Skill Match"
            percentage={75}
            label="Average Match"
            description="Your skills match several internship opportunities."
          />
        </section>

        <section className="dashboard-recommended">
          <div className="dashboard-section-heading">
            <h2>Recommended Jobs</h2>
            <p>
              Internship opportunities selected based on your profile and skills.
            </p>
          </div>

          <div className="dashboard-jobs-grid">
            {jobs.map((job) => (
              <JobCard key={job.title} job={job} />
            ))}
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