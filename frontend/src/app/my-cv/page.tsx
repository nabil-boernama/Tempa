"use client";

import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import { logout } from "@/lib/session";

type CvFile = {
  name: string;
  size: number;
  url: string;
};

const initialSkills = [
  "JavaScript",
  "Python",
  "React",
  "TypeScript",
  "UI/UX Design",
  "Figma",
  "SQL",
  "Git",
  "AWS",
];

type SidebarIconName =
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

function SidebarIcon({ name }: { name: SidebarIconName }) {
  const icons: Record<SidebarIconName, React.ReactNode> = {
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

function Icon({ name }: { name: string }) {
  const common = {
    width: 23,
    height: 23,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };

  switch (name) {
    case "file":
      return (
        <svg {...common}>
          <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9Z" />
          <path d="M13 2v7h7M8 15h8M8 18h6" />
        </svg>
      );
    case "upload":
      return (
        <svg {...common}>
          <path d="M12 16V4m-5 5 5-5 5 5" />
          <path d="M4 16v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4" />
        </svg>
      );
    case "eye":
      return (
        <svg {...common}>
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      );
    case "download":
      return (
        <svg {...common}>
          <path d="M12 3v12m-5-5 5 5 5-5" />
          <path d="M4 17v3h16v-3" />
        </svg>
      );
    case "trash":
      return (
        <svg {...common}>
          <path d="M3 6h18M8 6V4h8v2m-10 0 1 15h10l1-15M10 10v7m4-7v7" />
        </svg>
      );
    default:
      return null;
  }
}

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" },
  { label: "My Profile", href: "/my-profile", icon: "profile" },
  { label: "My CV", href: "/my-cv", icon: "file" },
  { label: "Job Vacancies", href: "/job-vacancies", icon: "briefcase" },
  { label: "My Jobs", href: "/my-jobs", icon: "saved" },
  { label: "Skill Analysis", href: "/skill-analysis", icon: "chart" },
  { label: "Mock Interview", href: "/mock-interview", icon: "interview" },
  { label: "Interview History", href: "/interview-history", icon: "history" },
];

export default function MyCVPage() {
  const inputRef = useRef<HTMLInputElement>(null);

  const [cvFile, setCvFile] = useState<CvFile | null>({
    name: "My_CV.pdf",
    size: 0,
    url: "",
  });

  const [skills, setSkills] = useState(initialSkills);
  const [isEditing, setIsEditing] = useState(false);
  const [newSkill, setNewSkill] = useState("");
  const [message, setMessage] = useState("");

  function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (file.type !== "application/pdf") {
      setMessage("Please upload a PDF file.");
      return;
    }

    if (file.size > 100 * 1024 * 1024) {
      setMessage("Maximum file size is 100 MB.");
      return;
    }

    const url = URL.createObjectURL(file);

    setCvFile({
      name: file.name,
      size: file.size,
      url,
    });

    setMessage("CV uploaded successfully.");
  }

  function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this CV?")) return;

    if (cvFile?.url) URL.revokeObjectURL(cvFile.url);

    setCvFile(null);
    setMessage("CV deleted.");
  }

  function handlePreview() {
    if (cvFile?.url) {
      window.open(cvFile.url, "_blank", "noopener,noreferrer");
    } else {
      setMessage("Preview is available after uploading your PDF.");
    }
  }

  function handleDownload() {
    if (!cvFile?.url) {
      setMessage("Please upload your CV first.");
      return;
    }

    const link = document.createElement("a");
    link.href = cvFile.url;
    link.download = cvFile.name;
    link.click();
  }

  function handleSave() {
    localStorage.setItem("tempa-cv-skills", JSON.stringify(skills));
    setIsEditing(false);
    setMessage("Changes saved successfully.");
  }

  function addSkill() {
    const value = newSkill.trim();

    if (!value || skills.includes(value)) return;

    setSkills((current) => [...current, value]);
    setNewSkill("");
  }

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
              className={item.label === "My CV" ? "active" : ""}
              aria-current={item.label === "My CV" ? "page" : undefined}
            >
              <SidebarIcon name={item.icon as SidebarIconName} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="dashboard-sidebar-bottom">
          <Link href="/settings">
            <SidebarIcon name="settings" />
            <span>Settings</span>
          </Link>

          <Link href="/login" onClick={logout}>
            <SidebarIcon name="logout" />
            <span>Logout</span>
          </Link>
        </div>
      </aside>

      <section className="dashboard-main my-cv-main">
        <header className="my-cv-header">
          <h1>My CV</h1>
          <p>Upload and manage your resume to improve your career readiness.</p>
        </header>

        {/* RESUME CARD */}
        <section className="my-cv-card">
          <div className="my-cv-card-heading">
            <h2>Your Resume</h2>
            {cvFile && <span className="my-cv-status">Uploaded</span>}
          </div>

          {cvFile ? (
            <>
              <div className="my-cv-file-row">
                <div className="my-cv-file-icon">
                  <Icon name="upload" />
                </div>

                <div className="my-cv-file-info">
                  <h3>{cvFile.name}</h3>
                  <p>
                    PDF Document
                    {cvFile.size > 0
                      ? `, ${(cvFile.size / (1024 * 1024)).toFixed(2)} MB`
                      : ", max. 100 MB"}
                  </p>
                </div>

                <div className="my-cv-file-actions">
                  <button
                    type="button"
                    onClick={handlePreview}
                    aria-label="Preview CV"
                    title="Preview"
                    className="my-cv-icon-button"
                  >
                    <Icon name="eye" />
                  </button>

                  <button
                    type="button"
                    onClick={handleDownload}
                    aria-label="Download CV"
                    title="Download"
                    className="my-cv-icon-button"
                  >
                    <Icon name="download" />
                  </button>

                  <button
                    type="button"
                    onClick={handleDelete}
                    aria-label="Delete CV"
                    title="Delete"
                    className="my-cv-icon-button delete"
                  >
                    <Icon name="trash" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                className="my-cv-update-button"
                onClick={() => inputRef.current?.click()}
              >
                Update CV
              </button>
            </>
          ) : (
            <div className="my-cv-empty">
              <Icon name="upload" />
              <h3>No CV uploaded yet</h3>
              <p>Upload your resume in PDF format to get started.</p>
              <button
                type="button"
                className="my-cv-primary-button"
                onClick={() => inputRef.current?.click()}
              >
                Upload CV
              </button>
            </div>
          )}

          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            hidden
            onChange={handleUpload}
          />
        </section>

        {/* EXTRACTED INFORMATION */}
        <section className="my-cv-card my-cv-extracted">
          <div className="my-cv-card-heading">
            <h2>Extracted Information</h2>
            <span className="my-cv-status">AI Extracted</span>
          </div>

          <div className="my-cv-section">
            <h3>Skills</h3>

            {isEditing ? (
              <div className="my-cv-skill-editor">
                <div className="my-cv-skills">
                  {skills.map((skill) => (
                    <span className="my-cv-skill editable" key={skill}>
                      {skill}
                      <button
                        type="button"
                        onClick={() =>
                          setSkills((current) =>
                            current.filter((item) => item !== skill),
                          )
                        }
                        aria-label={`Remove ${skill}`}
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <div className="my-cv-add-skill">
                  <input
                    value={newSkill}
                    onChange={(event) => setNewSkill(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        addSkill();
                      }
                    }}
                    placeholder="Add a skill"
                  />
                  <button type="button" onClick={addSkill}>
                    Add
                  </button>
                </div>
              </div>
            ) : (
              <div className="my-cv-skills">
                {skills.map((skill) => (
                  <span className="my-cv-skill" key={skill}>
                    {skill}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="my-cv-section">
            <h3>Experience</h3>

            <article className="my-cv-entry">
              <h4>UI/UX Designer Intern</h4>
              <p>PT Kreatif Bersama Indonesia | Jul 2025 - Dec 2025</p>
              <p>
                Designed and improved websites, mobile apps, and other digital
                products so they are visibly clear and easy to use.
              </p>
            </article>

            <article className="my-cv-entry">
              <h4>Frontend Developer Intern</h4>
              <p>PT Digital Indonesia | Jan 2025 - Jun 2025</p>
              <p>
                Developed responsive web interfaces using React and TypeScript.
              </p>
            </article>
          </div>

          <div className="my-cv-section my-cv-education">
            <h3>Education</h3>
            <article className="my-cv-entry">
              <h4>Universitas Gadjah Mada</h4>
              <p>Information Technology | Jul 2024 - Present</p>
              <p>
                Currently pursuing a Bachelor’s degree in Information
                Technology.
              </p>
            </article>
          </div>
        </section>

        {message && (
          <p className="my-cv-message" role="status">
            {message}
          </p>
        )}

        {/* BOTTOM ACTIONS */}
        <div className="my-cv-bottom-actions">
          <button
            type="button"
            className="my-cv-edit-button"
            onClick={() => {
              setIsEditing((current) => !current);
              setMessage("");
            }}
          >
            {isEditing ? "Cancel Editing" : "Edit Information"}
          </button>

          <button
            type="button"
            className="my-cv-save-button"
            onClick={handleSave}
          >
            Save Changes
          </button>
        </div>
      </section>
    </main>
  );
}