"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import {
  fetchProfile,
  saveProfile,
  splitInterests,
  type Profile,
} from "@/lib/profile";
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

const emptyProfile: Profile = {
  name: "",
  campus: "",
  major: "",
  semester: 0,
  career_interest: "",
  six_month_goal: "",
};

function ProfileForm({
  initial,
  saving,
  error,
  onCancel,
  onSubmit,
}: {
  initial: Profile;
  saving: boolean;
  error: string;
  onCancel: () => void;
  onSubmit: (profile: Profile) => void;
}) {
  const [form, setForm] = useState(initial);

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(form);
  }

  return (
    <article className="profile-info-card profile-edit-card">
      <div className="profile-card-heading">
        <div>
          <h2>Edit Profile</h2>
          <p>Data ini dipakai untuk rekomendasi lowongan dan sesi gladi.</p>
        </div>
      </div>

      <form className="login-form profile-edit-form" onSubmit={handleSubmit}>
        <div className="login-field">
          <label htmlFor="profile-name">Full Name</label>
          <input
            id="profile-name"
            value={form.name}
            onChange={(event) => update("name", event.target.value)}
            maxLength={120}
            required
          />
        </div>

        <div className="login-field">
          <label htmlFor="profile-campus">University</label>
          <input
            id="profile-campus"
            value={form.campus}
            onChange={(event) => update("campus", event.target.value)}
            maxLength={180}
            required
          />
        </div>

        <div className="login-field">
          <label htmlFor="profile-major">Major</label>
          <input
            id="profile-major"
            value={form.major}
            onChange={(event) => update("major", event.target.value)}
            maxLength={180}
            required
          />
        </div>

        <div className="login-field">
          <label htmlFor="profile-semester">Semester</label>
          <input
            id="profile-semester"
            type="number"
            min={0}
            max={20}
            value={form.semester}
            onChange={(event) => update("semester", Number(event.target.value))}
            required
          />
        </div>

        <div className="login-field">
          <label htmlFor="profile-interest">
            Career Interests (pisahkan dengan koma)
          </label>
          <input
            id="profile-interest"
            value={form.career_interest}
            onChange={(event) => update("career_interest", event.target.value)}
            placeholder="Software Engineer, UI/UX Designer"
            maxLength={300}
          />
        </div>

        <div className="login-field">
          <label htmlFor="profile-goal">6-Month Target</label>
          <input
            id="profile-goal"
            value={form.six_month_goal}
            onChange={(event) => update("six_month_goal", event.target.value)}
            placeholder="Secure an internship opportunity"
            maxLength={1000}
          />
        </div>

        {error && (
          <p className="login-message error" role="alert">
            {error}
          </p>
        )}

        <div className="profile-edit-actions">
          <button type="submit" className="login-submit" disabled={saving}>
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
          <button
            type="button"
            className="profile-cancel-button"
            onClick={onCancel}
            disabled={saving}
          >
            Batal
          </button>
        </div>
      </form>
    </article>
  );
}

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
  const session = useSession();
  const [saved, setSaved] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    if (!session) return;
    fetchProfile(session.token)
      .then((profile) => {
        setSaved(profile);
        // Profil yang belum pernah diisi langsung dibuka dalam mode edit.
        if (!profile) setEditing(true);
      })
      .catch((error) =>
        setLoadError(
          error instanceof ApiError ? error.message : "Profil gagal dimuat.",
        ),
      )
      .finally(() => setLoading(false));
  }, [session]);

  async function handleSave(profile: Profile) {
    if (!session) return;
    setSaving(true);
    setSaveError("");
    try {
      setSaved(await saveProfile(session.token, profile));
      setEditing(false);
    } catch (error) {
      setSaveError(
        error instanceof ApiError ? error.message : "Profil gagal disimpan.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (!session) return null;

  const profile = {
    fullName: saved?.name || session.account.full_name || "",
    email: session.account.email,
    university: saved?.campus ?? "",
    major: saved?.major ?? "",
    semester: saved ? String(saved.semester) : "",
    careerInterests: splitInterests(saved?.career_interest ?? ""),
    sixMonthTarget: saved?.six_month_goal ?? "",
  };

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

          <Link href="/login" onClick={logout}>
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
            <h2>{profile.fullName || "Nama belum diisi"}</h2>
            <p>{profile.email}</p>

            <span
              className={`profile-status ${
                isProfileComplete ? "complete" : "incomplete"
              }`}
            >
              {isProfileComplete ? "Profile Complete" : "Profile Incomplete"}
            </span>
          </div>

          {!editing && !loading && !loadError && (
            <button
              type="button"
              className="profile-edit-button"
              onClick={() => {
                setSaveError("");
                setEditing(true);
              }}
            >
              Edit Profile
            </button>
          )}
        </section>

        {loadError && (
          <p className="login-message error" role="alert">
            {loadError}
          </p>
        )}

        {editing && (
          <ProfileForm
            initial={saved ?? emptyProfile}
            saving={saving}
            error={saveError}
            onCancel={() => setEditing(false)}
            onSubmit={handleSave}
          />
        )}

        {/* PROFILE INFORMATION */}
        {!editing && !loading && !loadError && (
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
        )}
      </section>
    </main>
  );
}