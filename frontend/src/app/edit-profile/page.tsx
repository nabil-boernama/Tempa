"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";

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
  {
    label: "Job Vacancies",
    href: "/job-vacancies",
    icon: "briefcase" as const,
  },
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

type ProfileForm = {
  fullName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  location: string;
  preferredJobTitle: string;
  employmentType: string;
  industry: string;
  preferredLocation: string;
  workMode: string[];
  university: string;
  major: string;
  semester: string;
};

const initialForm: ProfileForm = {
  fullName: "Yuki Shafa Maheswari",
  email: "yukishafa@emailexample.com",
  phone: "628161234567",
  dateOfBirth: "2008-01-01",
  location: "",
  preferredJobTitle: "",
  employmentType: "Internship",
  industry: "",
  preferredLocation: "",
  workMode: ["Office", "Hybrid", "Remote"],
  university: "Universitas Gadjah Mada",
  major: "Information Technology",
  semester: "5",
};

const workModes = ["Office", "Hybrid", "Remote"];

function FormField({
  label,
  value,
  onChange,
  placeholder,
  type = "text",
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  type?: string;
  readOnly?: boolean;
}) {
  return (
    <div className="edit-profile-field">
      <label>{label}</label>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        readOnly={readOnly}
        onChange={(event) => onChange(event.target.value)}
      />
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
  const [form, setForm] = useState<ProfileForm>(initialForm);
  const [message, setMessage] = useState("");

  function updateField<K extends keyof ProfileForm>(
    field: K,
    value: ProfileForm[K],
  ) {
    setForm((current) => ({ ...current, [field]: value }));
    setMessage("");
  }

  function toggleWorkMode(mode: string) {
    const updated = form.workMode.includes(mode)
      ? form.workMode.filter((item) => item !== mode)
      : [...form.workMode, mode];

    updateField("workMode", updated);
  }

  function handleDiscard() {
    setForm(initialForm);
    router.push("/my-profile");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    localStorage.setItem("tempa-profile", JSON.stringify(form));

    router.push("/my-profile");
  }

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

          <Link href="/login">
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

        <form onSubmit={handleSubmit}>
          <div className="edit-profile-grid">
            {/* PERSONAL INFORMATION */}
            <FormCard title="Personal Information">
              <FormField
                label="Full Name"
                value={form.fullName}
                onChange={(value) => updateField("fullName", value)}
                placeholder="Enter your full name"
              />

              <FormField
                label="Email Address"
                value={form.email}
                onChange={(value) => updateField("email", value)}
                type="email"
                placeholder="Enter your email address"
              />

              <FormField
                label="Phone Number"
                value={form.phone}
                onChange={(value) => updateField("phone", value)}
                placeholder="Enter your phone number"
              />

              <FormField
                label="Date of Birth"
                value={form.dateOfBirth}
                onChange={(value) => updateField("dateOfBirth", value)}
                type="date"
              />

              <FormField
                label="Location"
                value={form.location}
                onChange={(value) => updateField("location", value)}
                placeholder="Enter your city"
              />
            </FormCard>

            {/* CAREER PREFERENCES */}
            <FormCard title="Career Preferences">
              <FormField
                label="Preferred Job Title"
                value={form.preferredJobTitle}
                onChange={(value) => updateField("preferredJobTitle", value)}
                placeholder="Enter your preferred job title"
              />

              <div className="edit-profile-field">
                <label htmlFor="employmentType">Employment Type</label>
                <select
                  id="employmentType"
                  value={form.employmentType}
                  onChange={(event) =>
                    updateField("employmentType", event.target.value)
                  }
                >
                  <option value="">Select employment type</option>
                  <option value="Internship">Internship</option>
                  <option value="Full-time">Full-time</option>
                  <option value="Part-time">Part-time</option>
                  <option value="Freelance">Freelance</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>

              <FormField
                label="Industry"
                value={form.industry}
                onChange={(value) => updateField("industry", value)}
                placeholder="Enter your industry"
              />

              <FormField
                label="Preferred Location"
                value={form.preferredLocation}
                onChange={(value) => updateField("preferredLocation", value)}
                placeholder="Enter your preferred location"
              />

              <div className="edit-profile-field">
                <label>Work Mode</label>
                <div className="work-mode-options">
                  {workModes.map((mode) => (
                    <label
                      key={mode}
                      className={`work-mode-option ${
                        form.workMode.includes(mode) ? "selected" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.workMode.includes(mode)}
                        onChange={() => toggleWorkMode(mode)}
                      />
                      <span>{mode}</span>
                    </label>
                  ))}
                </div>
              </div>
            </FormCard>

            {/* ACADEMIC INFORMATION */}
            <FormCard title="Academic Information">
              <FormField
                label="University"
                value={form.university}
                onChange={(value) => updateField("university", value)}
                placeholder="Enter your university"
              />

              <FormField
                label="Major"
                value={form.major}
                onChange={(value) => updateField("major", value)}
                placeholder="Enter your major"
              />

              <FormField
                label="Semester"
                value={form.semester}
                onChange={(value) => updateField("semester", value)}
                placeholder="Enter your semester"
              />
            </FormCard>
          </div>

          {message && (
            <p className="edit-profile-message" role="status">
              {message}
            </p>
          )}

          {/* ACTION BUTTONS */}
          <div className="edit-profile-actions">
            <button
              type="button"
              className="edit-profile-discard"
              onClick={handleDiscard}
            >
              Discard Changes
            </button>

            <button type="submit" className="edit-profile-save">
              Save Changes
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
