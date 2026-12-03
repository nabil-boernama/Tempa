"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  errorText,
  formatDate,
  getJob,
  initialOf,
  latestConfirmedCv,
  listMyJobs,
  matchMyJob,
  readStoredMatches,
  reportMyJob,
  saveCatalogJob,
  deleteMyJob,
  setMyJobStatus,
  skillAnalysisHref,
  storeMatch,
  type CuratedJob,
  type JobStatus,
  type MatchResult,
  type PersonalJob,
} from "@/lib/jobs";
import { logout, useSession } from "@/lib/session";
import "../job-vacancies.css";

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
  | "building"
  | "external"
  | "alert";

function Icon({ name }: { name: IconName }) {
  const icons: Record<IconName, ReactNode> = {
    dashboard: <>
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </>,
    profile: <>
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21c.6-4 3.4-6 8-6s7.4 2 8 6" />
    </>,
    file: <>
      <path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
      <path d="M14 3v6h5M8 13h8M8 17h6" />
    </>,
    briefcase: <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
    </>,
    saved: <>
      <path d="M6 3h12a2 2 0 0 1 2 2v16l-8-5-8 5V5a2 2 0 0 1 2-2Z" />
      <path d="m9 10 2 2 4-4" />
    </>,
    chart: <>
      <path d="M3 3v18h18" />
      <path d="m7 14 4-4 3 3 6-7M16 6h4v4" />
    </>,
    interview: <>
      <path d="M4 5h13a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H9l-5 3V5Z" />
      <path d="M8 10h8M8 14h5" />
    </>,
    history: <>
      <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
      <path d="M3 3v5h5M12 7v5l3 2" />
    </>,
    settings: <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19 13.5a7 7 0 0 0 0-3l2-1.5-2-3.5-2.3 1a8 8 0 0 0-2.5-1.4L14 2h-4l-.4 3.1A8 8 0 0 0 7 6.5l-2.3-1-2 3.5 2 1.5a7 7 0 0 0 0 3l-2 1.5 2 3.5 2.3-1a8 8 0 0 0 2.5 1.4L10 22h4l.4-3.1a8 8 0 0 0 2.5-1.4l2.3 1 2-3.5Z" />
    </>,
    logout: <>
      <path d="M10 17l5-5-5-5M15 12H3" />
      <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
    </>,
    building: <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 21V9h6v12M7 7h.01M17 7h.01M7 11h.01M17 11h.01M7 15h.01M17 15h.01" />
    </>,
    external: <>
      <path d="M14 3h7v7M10 14 21 3" />
      <path d="M19 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h6" />
    </>,
    alert: <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v5M12 16h.01" />
    </>,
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


type Loaded = { job: CuratedJob; entry: PersonalJob | null };

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const session = useSession();
  const [data, setData] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState<{ status: "missing" | "error"; message: string } | null>(
    null,
  );
  const [busy, setBusy] = useState<"save" | "status" | "match" | "report" | null>(null);
  const [actionError, setActionError] = useState("");
  const [match, setMatch] = useState<MatchResult | null>(null);
  const [noCv, setNoCv] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reason, setReason] = useState("");
  const [reportDone, setReportDone] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!session) return;
    let active = true;
    Promise.all([getJob(params.id), listMyJobs(session.token)])
      .then(([job, mine]) => {
        if (!active) return;
        const entry = mine.find((item) => item.catalog_id === job.id) ?? null;
        setData({ job, entry });
        const stored = entry
          ? readStoredMatches(session.account.id).find((item) => item.job_id === entry.id)
          : undefined;
        setMatch(stored ?? null);
        setLoadError(null);
      })
      .catch((error) => {
        if (!active) return;
        const missing = error?.status === 404;
        setLoadError({ status: missing ? "missing" : "error", message: errorText(error) });
      });
    return () => {
      active = false;
    };
  }, [session, params.id, reload]);

  if (!session) return null;

  async function ensureEntry(job: CuratedJob, status: JobStatus = "saved") {
    if (!session) throw new Error("no session");
    if (data?.entry) return data.entry;
    const created = await saveCatalogJob(session.token, job.id, status);
    setData((current) => (current ? { ...current, entry: created } : current));
    return created;
  }

  async function toggleSave() {
    if (!session || !data) return;
    setBusy("save");
    setActionError("");
    try {
      if (data.entry) {
        await deleteMyJob(session.token, data.entry.id);
        setData({ ...data, entry: null });
        setMatch(null);
      } else {
        await ensureEntry(data.job);
      }
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setBusy(null);
    }
  }

  async function toggleApplied() {
    if (!session || !data) return;
    setBusy("status");
    setActionError("");
    try {
      const entry = await ensureEntry(data.job, "applied");
      const next: JobStatus = entry.status === "applied" && data.entry ? "saved" : "applied";
      const updated =
        entry.status === next ? entry : await setMyJobStatus(session.token, entry.id, next);
      setData((current) => (current ? { ...current, entry: updated } : current));
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setBusy(null);
    }
  }

  async function analyze() {
    if (!session || !data) return;
    setBusy("match");
    setActionError("");
    setNoCv(false);
    try {
      const cv = await latestConfirmedCv(session.token);
      if (!cv) {
        setNoCv(true);
        return;
      }
      const entry = await ensureEntry(data.job);
      const result = await matchMyJob(session.token, entry.id, cv.id);
      setMatch(result);
      storeMatch(session.account.id, {
        ...result,
        job_id: entry.id,
        catalog_id: data.job.id,
        title: data.job.title,
        organization: data.job.organization,
        cv_id: cv.id,
        analyzed_at: new Date().toISOString(),
      });
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setBusy(null);
    }
  }

  async function sendReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !data) return;
    setBusy("report");
    setActionError("");
    try {
      const entry = await ensureEntry(data.job);
      await reportMyJob(session.token, entry.id, reason.trim());
      setReportDone(true);
      setReason("");
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setBusy(null);
    }
  }

  const sidebar = (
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
            className={item.label === "Job Vacancies" ? "active" : ""}
            aria-current={item.label === "Job Vacancies" ? "page" : undefined}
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
  );

  if (loadError || !data) {
    return (
      <main className="dashboard-page">
        {sidebar}
        <section className="dashboard-main job-detail-main">
          <div className="job-detail-container">
            {loadError ? (
              <div className="job-empty-state">
                <h3>
                  {loadError.status === "missing"
                    ? "Lowongan tidak ditemukan"
                    : "Lowongan gagal dimuat"}
                </h3>
                <p>
                  {loadError.status === "missing"
                    ? "Lowongan ini tidak ada atau sudah dinonaktifkan admin."
                    : loadError.message}
                </p>
                {loadError.status === "error" ? (
                  <button type="button" onClick={() => setReload((value) => value + 1)}>
                    Coba lagi
                  </button>
                ) : null}
              </div>
            ) : (
              <div className="jv-loading" aria-busy="true">
                Memuat detail lowongan...
              </div>
            )}
            <div className="job-detail-back">
              <Link href="/job-vacancies">← Kembali ke Daftar Lowongan</Link>
            </div>
          </div>
        </section>
      </main>
    );
  }

  const { job, entry } = data;

  return (
    <main className="dashboard-page">
      {sidebar}

      <section className="dashboard-main job-detail-main">
        <header className="job-detail-page-header">
          <h1>Detail Lowongan Kerja</h1>
          <p>
            Temukan informasi lengkap mengenai posisi, kualifikasi, dan tanggung jawab pekerjaan.
          </p>
        </header>

        <div className="job-detail-container">
          <div className="job-breadcrumb">
            <Link href="/job-vacancies">Lowongan Kerja</Link>
            <span>|</span>
            <span>Detail Lowongan</span>
          </div>

          <div className="job-detail-heading">
            <div className="job-detail-identity">
              <div className="job-detail-company-logo">{initialOf(job.organization)}</div>
              <div>
                <h2>{job.title}</h2>
                <p>{job.organization}</p>
                <div className="job-detail-tags">
                  <span>{job.location}</span>
                  {job.unit ? <span>{job.unit}</span> : null}
                  {entry ? (
                    <span>{entry.status === "applied" ? "Sudah dilamar" : "Disimpan"}</span>
                  ) : null}
                  {match ? <strong>{match.score}% Match</strong> : null}
                </div>
              </div>
            </div>

            <div className="job-company-action">
              <a
                href={job.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="job-company-button"
              >
                <Icon name="external" />
                Buka Sumber Lowongan
              </a>
              <div className="job-external-notice">
                <Icon name="alert" />
                <span>
                  Anda akan diarahkan ke situs eksternal untuk melihat informasi dan proses
                  pendaftaran lebih lanjut.
                </span>
              </div>
            </div>
          </div>

          <div className="jv-detail-actions">
            <button
              type="button"
              className={`jv-action${entry ? " active" : ""}`}
              onClick={toggleSave}
              disabled={busy !== null}
              aria-pressed={Boolean(entry)}
            >
              <Icon name="saved" />
              {busy === "save" ? "Memproses..." : entry ? "Tersimpan di My Jobs" : "Simpan"}
            </button>
            <button
              type="button"
              className={`jv-action${entry?.status === "applied" ? " active" : ""}`}
              onClick={toggleApplied}
              disabled={busy !== null}
              aria-pressed={entry?.status === "applied"}
            >
              <Icon name="briefcase" />
              {busy === "status"
                ? "Memproses..."
                : entry?.status === "applied"
                  ? "Sudah dilamar (batalkan)"
                  : "Tandai sudah melamar"}
            </button>
            <button
              type="button"
              className="jv-action primary"
              onClick={analyze}
              disabled={busy !== null}
            >
              <Icon name="chart" />
              {busy === "match" ? "Menganalisis..." : "Analisis kecocokan"}
            </button>
            <button
              type="button"
              className="jv-action"
              onClick={() => {
                setShowReport(true);
                setReportDone(false);
              }}
              disabled={busy !== null}
            >
              <Icon name="alert" />
              Laporkan masalah
            </button>
          </div>

          {actionError ? (
            <p className="jv-alert" role="alert" style={{ marginTop: 12 }}>
              {actionError}
            </p>
          ) : null}

          {noCv ? (
            <p className="jv-alert" role="alert" style={{ marginTop: 12 }}>
              Kamu belum punya CV yang hasil ekstraksinya sudah dikonfirmasi.{" "}
              <Link href="/my-cv">Unggah dan konfirmasi CV di My CV</Link> untuk menganalisis
              kecocokan.
            </p>
          ) : null}

          {match ? (
            <section className="job-detail-card jv-match" aria-live="polite">
              <h3>Hasil Analisis Kecocokan</h3>
              <div className="jv-match-score">
                <strong>{match.score}%</strong>
                <span>
                  {match.matched_skills.length} dari{" "}
                  {match.matched_skills.length + match.missing_skills.length} skill cocok
                </span>
              </div>
              {match.matched_skills.length > 0 ? (
                <>
                  <h4>Skill yang sudah kamu kuasai</h4>
                  <ul className="jv-skill-list matched">
                    {match.matched_skills.map((skill) => (
                      <li key={skill}>{skill}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              {match.missing_skills.length > 0 ? (
                <>
                  <h4>Skill yang perlu dikembangkan</h4>
                  <ul className="jv-skill-list missing">
                    {match.missing_skills.map((skill) => (
                      <li key={skill}>{skill}</li>
                    ))}
                  </ul>
                </>
              ) : null}
              {entry ? (
                <p className="jv-note">
                  <Link href={skillAnalysisHref(entry.id)}>
                    Lihat rekomendasi lengkap di Skill Analysis →
                  </Link>
                </p>
              ) : null}
            </section>
          ) : null}

          <div className="job-detail-grid">
            <section className="job-detail-card">
              <h3>Deskripsi Pekerjaan</h3>
              <p className="job-detail-muted">Penjelasan mengenai posisi pekerjaan.</p>
              <p className="jv-description">{job.description}</p>
            </section>

            <section className="job-detail-card">
              <h3>Ringkasan Lowongan</h3>

              <div className="job-summary-item">
                <span>Instansi</span>
                <strong>{job.organization}</strong>
              </div>

              <div className="job-summary-item">
                <span>Lokasi</span>
                <strong>{job.location}</strong>
              </div>

              <div className="job-summary-item">
                <span>Pendaftaran dibuka</span>
                <strong>{formatDate(job.application_opens)}</strong>
              </div>

              <div className="job-summary-item">
                <span>Tenggat pendaftaran</span>
                <strong>{formatDate(job.application_deadline)}</strong>
              </div>

              <div className="job-summary-item">
                <span>Diverifikasi tim</span>
                <strong>{formatDate(job.verified_on)}</strong>
              </div>
            </section>
          </div>

          <section className="job-detail-card job-detail-extra">
            <h3>Keahlian yang Dibutuhkan</h3>
            <div className="job-skill-tags">
              {job.skill_tags.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>
            <p className="jv-note">
              {job.skill_basis === "posting"
                ? "Daftar skill diambil dari isi pengumuman lowongan."
                : "Daftar skill disusun kurator Tempa dari bidang dan unit pada pengumuman."}
            </p>
          </section>

          <div className="job-detail-back">
            <Link href="/job-vacancies">← Kembali ke Daftar Lowongan</Link>
          </div>
        </div>
      </section>

      {showReport && (
        <div className="job-modal-backdrop" onClick={() => setShowReport(false)}>
          <section
            className="job-modal jv-report"
            role="dialog"
            aria-modal="true"
            aria-labelledby="report-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="report-title">Laporkan masalah lowongan</h2>
            {reportDone ? (
              <>
                <p className="jv-success">Terima kasih. Laporanmu dikirim ke admin untuk ditinjau.</p>
                <button
                  type="button"
                  className="job-company-button"
                  style={{ marginTop: 16 }}
                  onClick={() => setShowReport(false)}
                >
                  Tutup
                </button>
              </>
            ) : (
              <form onSubmit={sendReport}>
                <p>
                  Contoh: tautan sumber mati, tenggat salah, atau isi lowongan berubah.
                  {entry ? "" : " Lowongan ini akan disimpan ke My Jobs agar laporan bisa dikirim."}
                </p>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={1000}
                  required
                  placeholder="Jelaskan masalahnya..."
                />
                {actionError ? (
                  <p className="jv-alert" role="alert" style={{ marginTop: 12 }}>
                    {actionError}
                  </p>
                ) : null}
                <button
                  type="submit"
                  className="job-company-button"
                  style={{ marginTop: 16 }}
                  disabled={busy === "report" || !reason.trim()}
                >
                  {busy === "report" ? "Mengirim..." : "Kirim laporan"}
                </button>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
