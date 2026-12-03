"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
} from "react";
import { ApiError } from "@/lib/api";
import {
  CV_LIMITS,
  deleteCv,
  downloadCvFile,
  fetchCv,
  listCvs,
  saveExtraction,
  uploadCv,
  validateCvFile,
  type CVData,
  type CVDetails,
  type CVSummary,
  type UploadPhase,
} from "@/lib/cv";
import { logout, useSession } from "@/lib/session";
import "./cv.css";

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

type Notice = { text: string; tone: "success" | "error" };

type EntryKey = "experience" | "education";

function errorText(error: unknown, fallback: string) {
  return error instanceof ApiError ? error.message : fallback;
}

function formatDate(value: string) {
  // Backend menyimpan waktu UTC; di SQLite lokal zona waktunya tidak ikut terkirim.
  const hasZone = /(?:Z|[+-]\d{2}:?\d{2})$/.test(value);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(hasZone ? value : `${value}Z`));
}

// Rapikan isian sebelum dikirim: buang entri kosong dan skill ganda.
function cleanDraft(draft: CVData): CVData {
  const seen = new Set<string>();
  const skills = draft.skills
    .map((skill) => skill.trim())
    .filter((skill) => {
      const key = skill.toLowerCase();
      if (!skill || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  const entries = (items: string[]) =>
    items.map((item) => item.trim()).filter(Boolean);
  return {
    skills,
    experience: entries(draft.experience),
    education: entries(draft.education),
  };
}

function validateDraft(data: CVData): string | null {
  if (data.skills.length > CV_LIMITS.maxSkills)
    return `Skill maksimal ${CV_LIMITS.maxSkills} item.`;
  if (data.skills.some((skill) => skill.length > CV_LIMITS.maxSkillLength))
    return `Setiap skill maksimal ${CV_LIMITS.maxSkillLength} karakter.`;
  for (const [key, label] of [
    ["experience", "Pengalaman"],
    ["education", "Pendidikan"],
  ] as const) {
    if (data[key].length > CV_LIMITS.maxEntries)
      return `${label} maksimal ${CV_LIMITS.maxEntries} entri.`;
    if (data[key].some((entry) => entry.length > CV_LIMITS.maxEntryLength))
      return `Setiap entri ${label.toLowerCase()} maksimal ${CV_LIMITS.maxEntryLength} karakter.`;
  }
  return null;
}

function EntryEditor({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (items: string[]) => void;
}) {
  return (
    <div className="cv-entry-editor">
      {items.map((item, index) => (
        <div className="cv-entry-row" key={index}>
          <textarea
            value={item}
            maxLength={CV_LIMITS.maxEntryLength}
            rows={2}
            aria-label={`${label} ${index + 1}`}
            onChange={(event) =>
              onChange(
                items.map((current, i) =>
                  i === index ? event.target.value : current,
                ),
              )
            }
          />
          <button
            type="button"
            className="cv-entry-remove"
            aria-label={`Hapus ${label.toLowerCase()} ${index + 1}`}
            onClick={() => onChange(items.filter((_, i) => i !== index))}
          >
            ×
          </button>
        </div>
      ))}
      {items.length < CV_LIMITS.maxEntries && (
        <button
          type="button"
          className="cv-entry-add"
          onClick={() => onChange([...items, ""])}
        >
          + Tambah {label.toLowerCase()}
        </button>
      )}
    </div>
  );
}

function EntryList({ items, empty }: { items: string[]; empty: string }) {
  if (items.length === 0) return <p className="cv-muted">{empty}</p>;
  return (
    <>
      {items.map((item, index) => (
        <article className="my-cv-entry" key={index}>
          <p>{item}</p>
        </article>
      ))}
    </>
  );
}

function UploadProgress({ phase }: { phase: UploadPhase }) {
  const uploading = phase.stage === "uploading";
  return (
    <div className="cv-progress" role="status" aria-live="polite">
      <div className="cv-progress-label">
        <span>
          {uploading
            ? `Mengunggah PDF… ${phase.percent}%`
            : "Mengekstrak isi CV dengan AI… biasanya 10–40 detik."}
        </span>
      </div>
      <div className="cv-progress-track">
        <div
          className={`cv-progress-bar${uploading ? "" : " cv-progress-indeterminate"}`}
          style={uploading ? { width: `${phase.percent}%` } : undefined}
        />
      </div>
    </div>
  );
}

export default function MyCVPage() {
  const session = useSession();
  const token = session?.token ?? null;
  const inputRef = useRef<HTMLInputElement>(null);

  const [cvs, setCvs] = useState<CVSummary[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [active, setActive] = useState<CVDetails | null>(null);
  const [activeLoading, setActiveLoading] = useState(false);
  const [phase, setPhase] = useState<UploadPhase | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState<CVData>({
    skills: [],
    experience: [],
    education: [],
  });
  const [newSkill, setNewSkill] = useState("");
  const [saving, setSaving] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);

  const selectCv = useCallback(
    async (id: string) => {
      if (!token) return;
      setActiveLoading(true);
      setIsEditing(false);
      setNotice(null);
      try {
        setActive(await fetchCv(token, id));
      } catch (error) {
        setNotice({ text: errorText(error, "CV gagal dimuat."), tone: "error" });
      } finally {
        setActiveLoading(false);
      }
    },
    [token],
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    listCvs(token)
      .then(async (list) => {
        if (cancelled) return;
        setCvs(list);
        if (list.length === 0) return;
        setActiveLoading(true);
        try {
          const details = await fetchCv(token, list[0].id);
          if (!cancelled) setActive(details);
        } finally {
          if (!cancelled) setActiveLoading(false);
        }
      })
      .catch((error) => {
        if (!cancelled) setLoadError(errorText(error, "Daftar CV gagal dimuat."));
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !token) return;
    setNotice(null);
    const invalid = await validateCvFile(file);
    if (invalid) {
      setNotice({ text: invalid, tone: "error" });
      return;
    }
    setIsEditing(false);
    try {
      const created = await uploadCv(token, file, setPhase);
      setActive(created);
      setCvs((current) => [
        {
          id: created.id,
          filename: created.filename,
          confirmed: created.confirmed,
          created_at: created.created_at,
        },
        ...(current ?? []),
      ]);
      setNotice({
        text: "CV berhasil diunggah. Periksa hasil ekstraksi di bawah, lalu konfirmasi.",
        tone: "success",
      });
    } catch (error) {
      setNotice({ text: errorText(error, "CV gagal diunggah."), tone: "error" });
    } finally {
      setPhase(null);
    }
  }

  async function handleDelete() {
    if (!active || !token) return;
    if (!window.confirm(`Hapus CV "${active.filename}"? Tindakan ini tidak bisa dibatalkan.`))
      return;
    setFileBusy(true);
    setNotice(null);
    try {
      await deleteCv(token, active.id);
      const remaining = (cvs ?? []).filter((cv) => cv.id !== active.id);
      setCvs(remaining);
      setActive(null);
      setIsEditing(false);
      if (remaining.length > 0) await selectCv(remaining[0].id);
      setNotice({ text: "CV dihapus.", tone: "success" });
    } catch (error) {
      setNotice({ text: errorText(error, "CV gagal dihapus."), tone: "error" });
    } finally {
      setFileBusy(false);
    }
  }

  async function handleFile(mode: "preview" | "download") {
    if (!active || !token) return;
    // Jendela dibuka sebelum await agar tidak diblokir pemblokir pop-up.
    const preview = mode === "preview" ? window.open("", "_blank") : null;
    if (preview) preview.opener = null;
    setFileBusy(true);
    setNotice(null);
    try {
      const blob = await downloadCvFile(token, active.id);
      const url = URL.createObjectURL(blob);
      if (mode === "preview") {
        if (preview) preview.location.href = url;
        else window.open(url, "_blank", "noopener,noreferrer");
      } else {
        const link = document.createElement("a");
        link.href = url;
        link.download = active.filename;
        link.click();
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (error) {
      preview?.close();
      setNotice({ text: errorText(error, "File CV gagal diambil."), tone: "error" });
    } finally {
      setFileBusy(false);
    }
  }

  function startEditing() {
    if (!active) return;
    setDraft({
      skills: [...active.extracted.skills],
      experience: [...active.extracted.experience],
      education: [...active.extracted.education],
    });
    setNewSkill("");
    setNotice(null);
    setIsEditing(true);
  }

  async function confirmExtraction(data: CVData) {
    if (!active || !token) return;
    const cleaned = cleanDraft(data);
    const invalid = validateDraft(cleaned);
    if (invalid) {
      setNotice({ text: invalid, tone: "error" });
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const saved = await saveExtraction(token, active.id, cleaned);
      setActive(saved);
      setCvs((current) =>
        (current ?? []).map((cv) =>
          cv.id === saved.id ? { ...cv, confirmed: saved.confirmed } : cv,
        ),
      );
      setIsEditing(false);
      const empty =
        !cleaned.skills.length && !cleaned.experience.length && !cleaned.education.length;
      setNotice({
        text: empty
          ? "Tersimpan, tetapi semua bagian kosong. Isi minimal satu bagian agar CV bisa dipakai untuk matching lowongan."
          : "Hasil ekstraksi tersimpan dan dikonfirmasi.",
        tone: empty ? "error" : "success",
      });
    } catch (error) {
      setNotice({ text: errorText(error, "Perubahan gagal disimpan."), tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  function addSkill() {
    const value = newSkill.trim();
    if (!value) return;
    if (draft.skills.some((skill) => skill.toLowerCase() === value.toLowerCase())) {
      setNewSkill("");
      return;
    }
    if (draft.skills.length >= CV_LIMITS.maxSkills) {
      setNotice({ text: `Skill maksimal ${CV_LIMITS.maxSkills} item.`, tone: "error" });
      return;
    }
    setDraft((current) => ({ ...current, skills: [...current.skills, value] }));
    setNewSkill("");
  }

  function updateEntries(key: EntryKey, items: string[]) {
    setDraft((current) => ({ ...current, [key]: items }));
  }

  if (!session) return null;

  const uploading = phase !== null;
  const shown = isEditing ? draft : active?.extracted;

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
            {active && (
              <span className={`my-cv-status${active.confirmed ? "" : " cv-status-pending"}`}>
                {active.confirmed ? "Confirmed" : "Perlu dicek"}
              </span>
            )}
          </div>

          {cvs === null && !loadError ? (
            <p className="cv-muted" role="status">
              Memuat CV…
            </p>
          ) : loadError ? (
            <p className="cv-notice error" role="alert">
              {loadError}
            </p>
          ) : active ? (
            <>
              <div className="my-cv-file-row">
                <div className="my-cv-file-icon">
                  <Icon name="file" />
                </div>

                <div className="my-cv-file-info">
                  <h3 title={active.filename}>{active.filename}</h3>
                  <p>PDF Document, diunggah {formatDate(active.created_at)}</p>
                </div>

                <div className="my-cv-file-actions">
                  <button
                    type="button"
                    onClick={() => handleFile("preview")}
                    aria-label="Preview CV"
                    title="Preview"
                    className="my-cv-icon-button"
                    disabled={fileBusy || uploading}
                  >
                    <Icon name="eye" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleFile("download")}
                    aria-label="Download CV"
                    title="Download"
                    className="my-cv-icon-button"
                    disabled={fileBusy || uploading}
                  >
                    <Icon name="download" />
                  </button>

                  <button
                    type="button"
                    onClick={handleDelete}
                    aria-label="Delete CV"
                    title="Delete"
                    className="my-cv-icon-button delete"
                    disabled={fileBusy || uploading || saving}
                  >
                    <Icon name="trash" />
                  </button>
                </div>
              </div>

              {uploading ? (
                <UploadProgress phase={phase} />
              ) : (
                <button
                  type="button"
                  className="my-cv-update-button"
                  onClick={() => inputRef.current?.click()}
                  disabled={saving}
                >
                  Update CV
                </button>
              )}
              <p className="cv-hint">PDF berteks, maksimal 5 MB dan 10 halaman.</p>
            </>
          ) : uploading ? (
            <UploadProgress phase={phase} />
          ) : activeLoading ? (
            <p className="cv-muted" role="status">
              Memuat CV…
            </p>
          ) : (
            <div className="my-cv-empty">
              <Icon name="upload" />
              <h3>Belum ada CV</h3>
              <p>
                Unggah CV dalam format PDF (maksimal 5 MB, 10 halaman). AI akan
                mengekstrak skill, pengalaman, dan pendidikanmu.
              </p>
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

        {/* CV HISTORY */}
        {cvs && cvs.length > 1 && (
          <section className="my-cv-card">
            <div className="my-cv-card-heading">
              <h2>CV History</h2>
              <span className="cv-count">{cvs.length} CV</span>
            </div>
            <ul className="cv-history">
              {cvs.map((cv) => {
                const current = cv.id === active?.id;
                return (
                  <li key={cv.id}>
                    <button
                      type="button"
                      className={`cv-history-item${current ? " active" : ""}`}
                      aria-current={current ? "true" : undefined}
                      disabled={current || activeLoading || uploading || saving}
                      onClick={() => selectCv(cv.id)}
                    >
                      <span className="cv-history-name">{cv.filename}</span>
                      <span className="cv-history-meta">
                        {formatDate(cv.created_at)} ·{" "}
                        {cv.confirmed ? "Dikonfirmasi" : "Belum dikonfirmasi"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {/* EXTRACTED INFORMATION */}
        {active && shown && (
          <section className="my-cv-card my-cv-extracted">
            <div className="my-cv-card-heading">
              <h2>Extracted Information</h2>
              <span className={`my-cv-status${active.confirmed ? "" : " cv-status-pending"}`}>
                {active.confirmed ? "Confirmed" : "AI Extracted"}
              </span>
            </div>

            {!active.confirmed && !isEditing && (
              <p className="cv-review-hint">
                Ini hasil ekstraksi AI. Periksa dan perbaiki bila perlu, lalu
                konfirmasi agar CV bisa dipakai untuk matching lowongan.
              </p>
            )}

            {activeLoading ? (
              <p className="cv-muted" role="status">
                Memuat hasil ekstraksi…
              </p>
            ) : (
              <>
                <div className="my-cv-section">
                  <h3>Skills</h3>

                  {isEditing ? (
                    <div className="my-cv-skill-editor">
                      <div className="my-cv-skills">
                        {draft.skills.map((skill, index) => (
                          <span className="my-cv-skill editable" key={`${index}-${skill}`}>
                            {skill}
                            <button
                              type="button"
                              onClick={() =>
                                setDraft((current) => ({
                                  ...current,
                                  skills: current.skills.filter((_, i) => i !== index),
                                }))
                              }
                              aria-label={`Hapus ${skill}`}
                            >
                              ×
                            </button>
                          </span>
                        ))}
                      </div>

                      <div className="my-cv-add-skill">
                        <input
                          value={newSkill}
                          maxLength={CV_LIMITS.maxSkillLength}
                          onChange={(event) => setNewSkill(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === "Enter") {
                              event.preventDefault();
                              addSkill();
                            }
                          }}
                          placeholder="Tambah skill"
                          aria-label="Tambah skill"
                        />
                        <button type="button" onClick={addSkill}>
                          Add
                        </button>
                      </div>
                    </div>
                  ) : shown.skills.length > 0 ? (
                    <div className="my-cv-skills">
                      {shown.skills.map((skill, index) => (
                        <span className="my-cv-skill" key={`${index}-${skill}`}>
                          {skill}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="cv-muted">Tidak ada skill yang terbaca dari CV.</p>
                  )}
                </div>

                <div className="my-cv-section">
                  <h3>Experience</h3>
                  {isEditing ? (
                    <EntryEditor
                      label="Pengalaman"
                      items={draft.experience}
                      onChange={(items) => updateEntries("experience", items)}
                    />
                  ) : (
                    <EntryList
                      items={shown.experience}
                      empty="Tidak ada pengalaman yang terbaca dari CV."
                    />
                  )}
                </div>

                <div className="my-cv-section my-cv-education">
                  <h3>Education</h3>
                  {isEditing ? (
                    <EntryEditor
                      label="Pendidikan"
                      items={draft.education}
                      onChange={(items) => updateEntries("education", items)}
                    />
                  ) : (
                    <EntryList
                      items={shown.education}
                      empty="Tidak ada pendidikan yang terbaca dari CV."
                    />
                  )}
                </div>
              </>
            )}
          </section>
        )}

        {notice && (
          <p
            className={`my-cv-message cv-notice ${notice.tone}`}
            role={notice.tone === "error" ? "alert" : "status"}
          >
            {notice.text}
          </p>
        )}

        {/* BOTTOM ACTIONS */}
        {active && !activeLoading && (
          <div className="my-cv-bottom-actions">
            <button
              type="button"
              className="my-cv-edit-button"
              disabled={saving || uploading}
              onClick={() => {
                if (isEditing) {
                  setIsEditing(false);
                  setNotice(null);
                } else {
                  startEditing();
                }
              }}
            >
              {isEditing ? "Cancel Editing" : "Edit Information"}
            </button>

            {(isEditing || !active.confirmed) && (
              <button
                type="button"
                className="my-cv-save-button"
                disabled={saving || uploading}
                onClick={() => confirmExtraction(isEditing ? draft : active.extracted)}
              >
                {saving
                  ? "Menyimpan…"
                  : isEditing
                    ? "Save Changes"
                    : "Confirm Information"}
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
