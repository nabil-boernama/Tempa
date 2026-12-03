"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { fetchProfile, saveProfile, type Profile } from "@/lib/profile";
import { logout, useSession } from "@/lib/session";
import "./edit-profile.css";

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
    saved: (
      <>
        <path d="M6 3h12a2 2 0 0 1 2 2v16l-8-5-8 5V5a2 2 0 0 1 2-2Z" />
        <path d="m9 10 2 2 4-4" />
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
  {
    label: "Job Vacancies",
    href: "/job-vacancies",
    icon: "briefcase" as const,
  },
  { label: "My Jobs", href: "/my-jobs", icon: "saved" as const },
  { label: "Skill Analysis", href: "/skill-analysis", icon: "chart" as const },
  {
    label: "Mock Interview",
    href: "/mock-interview",
    icon: "interview" as const,
  },
  {
    label: "Interview History",
    href: "/interview-history",
    icon: "history" as const,
  },
];

// Isian form disimpan sebagai teks; semester dikonversi ke angka saat disimpan.
type ProfileForm = {
  name: string;
  campus: string;
  major: string;
  semester: string;
  career_interest: string;
  six_month_goal: string;
};

type FieldErrors = Partial<Record<keyof ProfileForm, string>>;

const emptyForm: ProfileForm = {
  name: "",
  campus: "",
  major: "",
  semester: "",
  career_interest: "",
  six_month_goal: "",
};

function toForm(profile: Profile | null): ProfileForm {
  if (!profile) return emptyForm;
  return { ...profile, semester: String(profile.semester) };
}

// Aturan sama dengan ProfileData di backend (backend/app/api/profile.py).
function validate(form: ProfileForm): FieldErrors {
  const errors: FieldErrors = {};
  if (!form.name.trim()) errors.name = "Nama lengkap wajib diisi.";
  else if (form.name.trim().length > 120) errors.name = "Nama maksimal 120 karakter.";
  if (!form.campus.trim()) errors.campus = "Kampus wajib diisi.";
  else if (form.campus.trim().length > 180) errors.campus = "Kampus maksimal 180 karakter.";
  if (!form.major.trim()) errors.major = "Jurusan wajib diisi.";
  else if (form.major.trim().length > 180) errors.major = "Jurusan maksimal 180 karakter.";
  const semester = form.semester.trim();
  if (!semester) errors.semester = "Semester wajib diisi.";
  else if (!/^\d+$/.test(semester) || Number(semester) > 20)
    errors.semester = "Semester berupa angka 0–20.";
  if (form.career_interest.trim().length > 300)
    errors.career_interest = "Minat karier maksimal 300 karakter.";
  if (form.six_month_goal.trim().length > 1000)
    errors.six_month_goal = "Target 6 bulan maksimal 1000 karakter.";
  return errors;
}

function FormField({
  id,
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  readOnly = false,
  maxLength,
  error,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: string;
  readOnly?: boolean;
  maxLength?: number;
  error?: string;
  hint?: string;
}) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className="edit-profile-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        placeholder={placeholder}
        readOnly={readOnly}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={error ? "ep-invalid" : undefined}
        onChange={(event) => onChange?.(event.target.value)}
      />
      {error ? (
        <span id={`${id}-error`} className="ep-field-error">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${id}-hint`} className="ep-field-hint">
            {hint}
          </span>
        )
      )}
    </div>
  );
}

function FormCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="edit-profile-card">
      <h2>{title}</h2>
      <div className="edit-profile-fields">{children}</div>
    </section>
  );
}

export default function EditProfilePage() {
  const router = useRouter();
  const session = useSession();
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    fetchProfile(session.token)
      .then((profile) => {
        if (cancelled) return;
        const next = toForm(profile);
        // Nama dari pendaftaran dipakai sebagai isian awal bila profil belum punya nama.
        if (!next.name && session.account.full_name) next.name = session.account.full_name;
        setForm(next);
      })
      .catch((error) => {
        if (!cancelled)
          setLoadError(error instanceof ApiError ? error.message : "Profil gagal dimuat.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [session]);

  function updateField(field: keyof ProfileForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || saving) return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage("Periksa kembali isian yang ditandai.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      await saveProfile(session.token, {
        name: form.name.trim(),
        campus: form.campus.trim(),
        major: form.major.trim(),
        semester: Number(form.semester.trim()),
        career_interest: form.career_interest.trim(),
        six_month_goal: form.six_month_goal.trim(),
      });
      router.push("/my-profile");
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Profil gagal disimpan.");
      setSaving(false);
    }
  }

  if (!session) return null;

  return (
    <main className="dashboard-page">
      {/* SIDEBAR */}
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
              className={item.label === "My Profile" ? "active" : ""}
              aria-current={item.label === "My Profile" ? "page" : undefined}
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
      <section className="dashboard-main edit-profile-main">
        <header className="edit-profile-header">
          <div>
            <h1>My Profile</h1>
            <p>Manage your personal information and career preferences.</p>
          </div>

          <div className="edit-profile-avatar">
            <Icon name="profile" />
          </div>
        </header>

        {loading ? (
          <p className="ep-status" role="status">
            Memuat profil…
          </p>
        ) : loadError ? (
          <div className="ep-load-error" role="alert">
            <p>{loadError}</p>
            <Link href="/my-profile">Kembali ke My Profile</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="edit-profile-grid">
              {/* PERSONAL INFORMATION */}
              <FormCard title="Personal Information">
                <FormField
                  id="ep-name"
                  label="Full Name"
                  value={form.name}
                  onChange={(value) => updateField("name", value)}
                  placeholder="Masukkan nama lengkap"
                  maxLength={120}
                  error={errors.name}
                />

                <FormField
                  id="ep-email"
                  label="Email Address"
                  value={session.account.email}
                  type="email"
                  readOnly
                  hint="Email akun tidak bisa diubah di sini."
                />
              </FormCard>

              {/* CAREER PREFERENCES */}
              <FormCard title="Career Preferences">
                <FormField
                  id="ep-interest"
                  label="Career Interests"
                  value={form.career_interest}
                  onChange={(value) => updateField("career_interest", value)}
                  placeholder="Software Engineer, UI/UX Designer"
                  maxLength={300}
                  error={errors.career_interest}
                  hint="Pisahkan dengan koma."
                />

                <FormField
                  id="ep-goal"
                  label="6-Month Target"
                  value={form.six_month_goal}
                  onChange={(value) => updateField("six_month_goal", value)}
                  placeholder="Mendapatkan magang di bidang teknologi"
                  maxLength={1000}
                  error={errors.six_month_goal}
                />
              </FormCard>

              {/* ACADEMIC INFORMATION */}
              <FormCard title="Academic Information">
                <FormField
                  id="ep-campus"
                  label="University"
                  value={form.campus}
                  onChange={(value) => updateField("campus", value)}
                  placeholder="Masukkan nama kampus"
                  maxLength={180}
                  error={errors.campus}
                />

                <FormField
                  id="ep-major"
                  label="Major"
                  value={form.major}
                  onChange={(value) => updateField("major", value)}
                  placeholder="Masukkan jurusan"
                  maxLength={180}
                  error={errors.major}
                />

                <FormField
                  id="ep-semester"
                  label="Semester"
                  value={form.semester}
                  onChange={(value) => updateField("semester", value)}
                  placeholder="0–20"
                  type="number"
                  error={errors.semester}
                />
              </FormCard>
            </div>

            {message && (
              <p className="edit-profile-message ep-error" role="alert">
                {message}
              </p>
            )}

            {/* ACTION BUTTONS */}
            <div className="edit-profile-actions">
              <button
                type="button"
                className="edit-profile-discard"
                onClick={() => router.push("/my-profile")}
                disabled={saving}
              >
                Discard Changes
              </button>

              <button type="submit" className="edit-profile-save" disabled={saving}>
                {saving ? "Menyimpan…" : "Save Changes"}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
