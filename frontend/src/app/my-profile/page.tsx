"use client";

import Link from "next/link";
import type { ReactNode } from "react";

type IconName =
  | "dashboard"
  | "profile"
  | "file"
  | "briefcase"
  | "chart"
  | "interview"
  | "history"
  | "settings"
  | "logout";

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
  { label: "Skill Analysis", href: "/skill-analysis", icon: "chart" as const },
  { label: "Mock Interview", href: "/mock-interview", icon: "interview" as const },
  { label: "Interview History", href: "/interview-history", icon: "history" as const },
];

// Contoh data tampilan sementara.
// Nantinya dapat diganti dengan data dari API/backend.
const profile = {
  fullName: "Yuki Shafa Maheswari",
  email: "yukishafa@emailexample.com",
  university: "Universitas Gadjah Mada",
  major: "Information Technology",
  semester: "5",
  careerInterests: ["Software Engineer", "UI/UX Designer"],
  sixMonthTarget: "Secure an internship opportunity",
};

function InfoCard({
  title,
  subtitle,
  status,
  children,
}: {
  title: string;
  subtitle: string;
  status: "Complete" | "Incomplete";
  children: ReactNode;
}) {
  return (
    <article className="profile-info-card">
      <div className="profile-card-heading">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>

        <span className={`profile-status ${status.toLowerCase()}`}>
          {status}
        </span>
      </div>

      <div className="profile-card-content">{children}</div>
    </article>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: ReactNode;
}) {
  return (
    <div className="profile-info-row">
      <span className="profile-info-label">{label}</span>
      <span className="profile-info-value">{value}</span>
    </div>
  );
}

export default function MyProfilePage() {
  const personalComplete = Boolean(profile.fullName && profile.email);
  const academicComplete = Boolean(
    profile.university && profile.major && profile.semester
  );
  const careerComplete = Boolean(
    profile.careerInterests.length > 0 && profile.sixMonthTarget
  );

  const completedSections = [
    personalComplete,
    academicComplete,
    careerComplete,
  ].filter(Boolean).length;

  const isProfileComplete = completedSections === 3;

  return (
    <main className="dashboard-page">
      {/* SIDEBAR */}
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
              className={item.label === "My Profile" ? "active" : ""}
              aria-current={
                item.label === "My Profile" ? "page" : undefined
              }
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

          <Link href="/login">
            <Icon name="logout" />
            <span>Logout</span>
          </Link>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <section className="dashboard-main profile-main">
        <header className="profile-page-heading">
          <h1>My Profile</h1>
          <p>Manage your personal information and career preferences.</p>
        </header>

        {/* PROFILE OVERVIEW */}
        <section className="profile-overview-card">
          <div className="profile-avatar">
            <Icon name="profile" />
          </div>

          <div className="profile-overview-details">
            <h2>{profile.fullName}</h2>
            <p>{profile.email}</p>

            <span
              className={`profile-status ${
                isProfileComplete ? "complete" : "incomplete"
              }`}
            >
              {isProfileComplete ? "Profile Complete" : "Profile Incomplete"}
            </span>
          </div>

          <Link href="/edit-profile" className="profile-edit-button">
            Edit Profile
          </Link>
        </section>

        {/* PROFILE INFORMATION */}
        <section className="profile-info-grid">
          <InfoCard
            title="Personal Information"
            subtitle="Your basic personal details"
            status={personalComplete ? "Complete" : "Incomplete"}
          >
            <InfoRow label="Full Name" value={profile.fullName || "Not provided"} />
            <InfoRow label="Email Address" value={profile.email || "Not provided"} />
          </InfoCard>

          <InfoCard
            title="Academic Information"
            subtitle="Your academic details"
            status={academicComplete ? "Complete" : "Incomplete"}
          >
            <InfoRow label="University" value={profile.university || "Not provided"} />
            <InfoRow label="Major" value={profile.major || "Not provided"} />
            <InfoRow label="Semester" value={profile.semester || "Not provided"} />
          </InfoCard>

          <InfoCard
            title="Career Preferences"
            subtitle="Your professional goals and interests"
            status={careerComplete ? "Complete" : "Incomplete"}
          >
            <InfoRow
              label="Career Interests"
              value={
                profile.careerInterests.length > 0
                  ? profile.careerInterests.join(", ")
                  : "Not provided"
              }
            />
            <InfoRow
              label="6-Month Target"
              value={profile.sixMonthTarget || "Not provided"}
            />
          </InfoCard>
        </section>
      </section>
    </main>
  );
}