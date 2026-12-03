"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { AppSidebar } from "@/components/app-shell/AppSidebar";
import UserJobModal from "@/components/jobs/UserJobModal";
import {
  deleteMyJob,
  errorText,
  formatDate,
  initialOf,
  jobTags,
  listMyJobs,
  matchesFromJobs,
  reportMyJob,
  setMyJobStatus,
  skillAnalysisHref,
  type JobStatus,
  type PersonalJob,
} from "@/lib/jobs";
import { useSession } from "@/lib/session";
import "./my-jobs.css";

type IconName = "briefcase" | "saved" | "search" | "plus" | "calendar" | "building";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const icons: Record<IconName, ReactNode> = {
    briefcase: <>
      <rect x="3" y="7" width="18" height="14" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
    </>,
    saved: <path d="M6 3h12a2 2 0 0 1 2 2v16l-8-5-8 5V5a2 2 0 0 1 2-2Z" />,
    search: <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4-4" />
    </>,
    plus: <>
      <path d="M12 5v14M5 12h14" />
    </>,
    calendar: <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M7 3v4M17 3v4M3 10h18M7 14h.01M11 14h.01M15 14h.01M7 17h.01M11 17h.01" />
    </>,
    building: <>
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M9 21V9h6v12M7 7h.01M17 7h.01M7 11h.01M17 11h.01" />
    </>,
  };

  return (
    <svg
      width={size}
      height={size}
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

export default function MyJobsPage() {
  const session = useSession();
  const [activeTab, setActiveTab] = useState<JobStatus>("saved");
  const [jobs, setJobs] = useState<PersonalJob[] | null>(null);
  const [scores, setScores] = useState<Map<string, number>>(new Map());
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [modal, setModal] = useState<{ editing?: PersonalJob } | null>(null);
  const [reporting, setReporting] = useState<PersonalJob | null>(null);
  const [reason, setReason] = useState("");
  const [reportBusy, setReportBusy] = useState(false);
  const [reportError, setReportError] = useState("");
  const [reportDone, setReportDone] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!session) return;
    let active = true;
    listMyJobs(session.token)
      .then((items) => {
        if (!active) return;
        setJobs(items);
        const stored = matchesFromJobs(items);
        setScores(new Map(stored.map((item) => [item.job_id, item.score])));
        setLoadError("");
      })
      .catch((error) => {
        if (active) setLoadError(errorText(error));
      });
    return () => {
      active = false;
    };
  }, [session, reload]);

  const savedCount = jobs?.filter((job) => job.status === "saved").length ?? 0;
  const appliedCount = jobs?.filter((job) => job.status === "applied").length ?? 0;

  const filteredJobs = useMemo(() => {
    const query = search.toLowerCase().trim();
    return (jobs ?? [])
      .filter((job) => job.status === activeTab)
      .filter(
        (job) =>
          !query ||
          [job.title, job.organization, job.location, ...job.required_skills].some((value) =>
            value.toLowerCase().includes(query),
          ),
      )
      .sort((a, b) => {
        if (sort === "match") {
          // Lowongan yang belum dianalisis ditaruh paling bawah.
          const diff = (scores.get(b.id) ?? -1) - (scores.get(a.id) ?? -1);
          if (diff !== 0) return diff;
        }
        return sort === "oldest"
          ? a.created_at.localeCompare(b.created_at)
          : b.created_at.localeCompare(a.created_at);
      });
  }, [jobs, scores, activeTab, search, sort]);

  function replace(updated: PersonalJob) {
    setJobs((current) =>
      current ? current.map((job) => (job.id === updated.id ? updated : job)) : current,
    );
  }

  async function changeStatus(job: PersonalJob, status: JobStatus) {
    if (!session) return;
    setPending(job.id);
    setActionError("");
    try {
      replace(await setMyJobStatus(session.token, job.id, status));
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setPending(null);
    }
  }

  async function remove(job: PersonalJob) {
    if (!session) return;
    if (!window.confirm(`Hapus "${job.title}" dari Lowongan Saya?`)) return;
    setPending(job.id);
    setActionError("");
    try {
      await deleteMyJob(session.token, job.id);
      setJobs((current) => (current ? current.filter((item) => item.id !== job.id) : current));
    } catch (error) {
      setActionError(errorText(error));
    } finally {
      setPending(null);
    }
  }

  function openReport(job: PersonalJob) {
    setReporting(job);
    setReason("");
    setReportError("");
    setReportDone(false);
  }

  async function sendReport(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || !reporting) return;
    setReportBusy(true);
    setReportError("");
    try {
      await reportMyJob(session.token, reporting.id, reason.trim());
      setReportDone(true);
      setReason("");
    } catch (error) {
      setReportError(errorText(error));
    } finally {
      setReportBusy(false);
    }
  }

  if (!session) return null;

  return (
    <main className="dashboard-page">
      <AppSidebar active="/my-jobs" role={session.account.role} />

      <section className="dashboard-main my-jobs-main">
        <header className="my-jobs-header">
          <div>
            <h1>Daftar Lowongan Saya</h1>
            <p>Kelola lowongan pekerjaan yang Anda simpan dan tambahkan.</p>
          </div>

          <button
            type="button"
            className="my-jobs-add-button"
            onClick={() => setModal({})}
          >
            <Icon name="plus" />
            Tambah Lowongan
          </button>
        </header>

        <div className="my-jobs-tabs" role="group" aria-label="Status lowongan">
          <button
            type="button"
            className={activeTab === "saved" ? "active" : ""}
            aria-pressed={activeTab === "saved"}
            onClick={() => setActiveTab("saved")}
          >
            <Icon name="saved" size={24} />
            <span>Lowongan Disimpan</span>
            <span className="my-jobs-count">{savedCount}</span>
          </button>

          <button
            type="button"
            className={activeTab === "applied" ? "active" : ""}
            aria-pressed={activeTab === "applied"}
            onClick={() => setActiveTab("applied")}
          >
            <Icon name="briefcase" size={24} />
            <span>Sudah Dilamar</span>
            <span className="my-jobs-count">{appliedCount}</span>
          </button>
        </div>

        <div className="my-jobs-toolbar">
          <label className="my-jobs-search">
            <Icon name="search" size={24} />
            <input
              type="search"
              placeholder="Cari lowongan berdasarkan posisi, perusahaan, atau lokasi..."
              aria-label="Cari lowongan"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <label className="my-jobs-sort">
            <span className="sr-only">Urutkan lowongan</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Urutkan: Terbaru Disimpan</option>
              <option value="oldest">Urutkan: Terlama Disimpan</option>
              <option value="match">Urutkan: Kecocokan Tertinggi</option>
            </select>
          </label>
        </div>

        {actionError ? (
          <p className="mj-alert" role="alert">
            {actionError}
          </p>
        ) : null}

        <div className="my-jobs-list">
          {loadError ? (
            <div className="my-jobs-empty">
              <Icon name="saved" size={32} />
              <h2>Daftar lowongan gagal dimuat</h2>
              <p>{loadError}</p>
              <button type="button" onClick={() => setReload((value) => value + 1)}>
                Coba lagi
              </button>
            </div>
          ) : !jobs ? (
            <div className="my-jobs-empty" aria-busy="true">
              <p>Memuat lowongan...</p>
            </div>
          ) : filteredJobs.length > 0 ? (
            filteredJobs.map((job) => {
              const score = scores.get(job.id);
              const busy = pending === job.id;
              const tags = jobTags(job);
              return (
                <article className="my-job-card" key={job.id}>
                  <div className="my-job-logo">
                    {job.organization ? initialOf(job.organization) : <Icon name="building" size={26} />}
                  </div>

                  <div className="my-job-content">
                    <div className="my-job-heading">
                      <div>
                        <h2>{job.title}</h2>
                        <p>{job.organization || "Perusahaan tidak disebutkan"}</p>
                      </div>
                      {score !== undefined ? (
                        <span className="my-job-match">{score}% Cocok</span>
                      ) : null}
                    </div>

                    {tags.length > 0 || !job.catalog_id ? (
                      <div className="my-job-tags">
                        {tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                        {!job.catalog_id ? (
                          <span className="mj-own-tag">Ditambahkan sendiri</span>
                        ) : null}
                      </div>
                    ) : null}

                    {job.description ? (
                      <p className="my-job-description mj-clamp">{job.description}</p>
                    ) : null}

                    <div className="my-job-footer">
                      <span>
                        <Icon name="calendar" size={19} />
                        Disimpan {formatDate(job.created_at)}
                      </span>
                      <div className="mj-actions">
                        <button
                          type="button"
                          onClick={() =>
                            changeStatus(job, job.status === "saved" ? "applied" : "saved")
                          }
                          disabled={busy}
                        >
                          {job.status === "saved" ? "Tandai sudah melamar" : "Kembalikan ke disimpan"}
                        </button>
                        <button
                          type="button"
                          className="mj-danger"
                          onClick={() => remove(job)}
                          disabled={busy}
                        >
                          Hapus
                        </button>
                        <button type="button" onClick={() => openReport(job)} disabled={busy}>
                          Laporkan
                        </button>
                        <Link href={skillAnalysisHref(job.id, true)}>Analisis kecocokan</Link>
                        {job.catalog_id ? (
                          <Link href={`/job-vacancies/${encodeURIComponent(job.catalog_id)}`}>
                            Lihat Detail <span aria-hidden="true">→</span>
                          </Link>
                        ) : (
                          <button
                            type="button"
                            className="mj-link"
                            onClick={() => setModal({ editing: job })}
                            disabled={busy}
                          >
                            Lihat &amp; Ubah <span aria-hidden="true">→</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="my-jobs-empty">
              <Icon name="saved" size={32} />
              <h2>Tidak ada lowongan ditemukan</h2>
              <p>
                {search
                  ? "Coba gunakan kata kunci pencarian yang berbeda."
                  : activeTab === "saved"
                    ? "Simpan lowongan dari Lowongan Kerja, atau tambahkan lowongan yang kamu temukan sendiri."
                    : "Lowongan yang kamu tandai sudah dilamar akan muncul di sini."}
              </p>
              {search ? (
                <button type="button" onClick={() => setSearch("")}>
                  Hapus pencarian
                </button>
              ) : activeTab === "saved" ? (
                <Link href="/job-vacancies" className="mj-empty-link">
                  Jelajahi Lowongan Kerja
                </Link>
              ) : null}
            </div>
          )}
        </div>
      </section>

      {modal && (
        <UserJobModal
          token={session.token}
          editing={modal.editing}
          onClose={() => setModal(null)}
          onSaved={(saved) => {
            setModal(null);
            if (modal.editing) {
              replace(saved);
            } else {
              setJobs((current) => [saved, ...(current ?? [])]);
              setActiveTab(saved.status);
              setSearch("");
            }
          }}
        />
      )}

      {reporting && (
        <div className="job-modal-backdrop" onClick={reportBusy ? undefined : () => setReporting(null)}>
          <section
            className="job-modal mj-report"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mj-report-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="mj-report-title">Laporkan masalah lowongan</h2>
            <p className="mj-report-job">{reporting.title}</p>
            {reportDone ? (
              <>
                <p className="mj-success">Terima kasih. Laporanmu dikirim ke admin untuk ditinjau.</p>
                <div className="mj-report-actions">
                  <button type="button" className="mj-primary" onClick={() => setReporting(null)}>
                    Tutup
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={sendReport}>
                <p>Contoh: tautan sumber mati, tenggat salah, atau isi lowongan menyesatkan.</p>
                <textarea
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  maxLength={1000}
                  required
                  placeholder="Jelaskan masalahnya..."
                  aria-label="Alasan laporan"
                />
                {reportError ? (
                  <p className="mj-alert" role="alert">
                    {reportError}
                  </p>
                ) : null}
                <div className="mj-report-actions">
                  <button
                    type="button"
                    className="mj-secondary"
                    onClick={() => setReporting(null)}
                    disabled={reportBusy}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="mj-primary"
                    disabled={reportBusy || !reason.trim()}
                  >
                    {reportBusy ? "Mengirim..." : "Kirim laporan"}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
