"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AppSidebar } from "@/components/app-shell/AppSidebar";
import {
  employmentTypeLabel,
  errorText,
  formatDate,
  getJob,
  initialOf,
  jobTags,
  latestConfirmedCv,
  listMyJobs,
  matchMyJob,
  matchesFromJobs,
  reportMyJob,
  saveCatalogJob,
  deleteMyJob,
  setMyJobStatus,
  skillAnalysisHref,
  type CuratedJob,
  type JobStatus,
  type MatchResult,
  type PersonalJob,
} from "@/lib/jobs";
import { useSession } from "@/lib/session";
import { JobDescription } from "../JobDescription";
import "../job-vacancies.css";

type IconName = "briefcase" | "saved" | "chart" | "external" | "alert";

function Icon({ name }: { name: IconName }) {
  const icons: Record<IconName, ReactNode> = {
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
        setMatch(entry ? (matchesFromJobs([entry])[0] ?? null) : null);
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

  const sidebar = <AppSidebar active="/job-vacancies" role={session.account.role} />;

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
                  {jobTags(job).map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                  {entry ? (
                    <span className="jv-status-pill">
                      {entry.status === "applied" ? "Sudah dilamar" : "Disimpan"}
                    </span>
                  ) : null}
                  {match ? <strong>{match.score}% Cocok</strong> : null}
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
                Kunjungi Situs Perusahaan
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
              {busy === "save" ? "Memproses..." : entry ? "Tersimpan di Lowongan Saya" : "Simpan"}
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
              <Link href="/my-cv">Unggah dan konfirmasi CV di CV Saya</Link> untuk menganalisis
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
                    Lihat rekomendasi lengkap di Analisa Kemampuan →
                  </Link>
                </p>
              ) : null}
            </section>
          ) : null}

          <div className="job-detail-grid">
            <section className="job-detail-card">
              <h3>Deskripsi Pekerjaan</h3>
              <p className="job-detail-muted">Penjelasan mengenai posisi pekerjaan.</p>
              <JobDescription text={job.description} />
            </section>

            <section className="job-detail-card">
              <h3>Ringkasan Lowongan</h3>

              <div className="job-summary-item">
                <span>Jenis pekerjaan</span>
                <strong>{employmentTypeLabel(job.employment_type)}</strong>
              </div>

              <div className="job-summary-item">
                <span>Lokasi</span>
                <strong>{job.location || "Belum diketahui"}</strong>
              </div>

              <div className="job-summary-item">
                <span>Sistem kerja</span>
                <strong>{job.work_mode || "Belum diketahui"}</strong>
              </div>

              <div className="job-summary-item">
                <span>Tanggal dibuka</span>
                <strong>{formatDate(job.application_opens)}</strong>
              </div>

              <div className="job-summary-item">
                <span>Tenggat pendaftaran</span>
                <strong>{formatDate(job.application_deadline)}</strong>
              </div>

              <div className="job-summary-item">
                <span>Diverifikasi tim Tempa</span>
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

            <h3 className="job-company-description-title">Tentang Perusahaan</h3>
            <p className="jv-company-name">{job.organization}</p>
            {job.unit ? <p className="jv-company-unit">Unit: {job.unit}</p> : null}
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
                  {entry ? "" : " Lowongan ini akan disimpan ke Lowongan Saya agar laporan bisa dikirim."}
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
