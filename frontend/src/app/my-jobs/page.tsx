"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import UserJobModal from "@/components/jobs/UserJobModal";
import {
  deleteMyJob,
  errorText,
  formatDate,
  initialOf,
  listMyJobs,
  pruneStoredMatches,
  setMyJobStatus,
  skillAnalysisHref,
  type JobStatus,
  type PersonalJob,
} from "@/lib/jobs";
import { logout, useSession } from "@/lib/session";
import "./my-jobs.css";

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
  | "search"
  | "plus"
  | "calendar"
  | "building"
  | "close";

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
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
    close: <>
      <path d="m18 6-12 12M6 6l12 12" />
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
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!session) return;
    let active = true;
    listMyJobs(session.token)
      .then((items) => {
        if (!active) return;
        setJobs(items);
        const stored = pruneStoredMatches(
          session.account.id,
          new Set(items.map((item) => item.id)),
        );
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
      .sort((a, b) =>
        sort === "oldest"
          ? a.created_at.localeCompare(b.created_at)
          : b.created_at.localeCompare(a.created_at),
      );
  }, [jobs, activeTab, search, sort]);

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
    if (!window.confirm(`Hapus "${job.title}" dari My Jobs?`)) return;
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

  if (!session) return null;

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
              className={item.label === "My Jobs" ? "active" : ""}
              aria-current={item.label === "My Jobs" ? "page" : undefined}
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

      <section className="dashboard-main my-jobs-main">
        <header className="my-jobs-header">
          <div>
            <h1>Daftar Lowonganku</h1>
            <p>Kelola lowongan yang kamu simpan, lamar, dan tambahkan sendiri.</p>
          </div>

          <button
            type="button"
            className="my-jobs-add-button"
            onClick={() => setModal({})}
          >
            <Icon name="plus" />
            Tambah lowongan sendiri
          </button>
        </header>

        <div className="my-jobs-tabs">
          <button
            type="button"
            className={activeTab === "saved" ? "active" : ""}
            onClick={() => setActiveTab("saved")}
          >
            <Icon name="saved" size={24} />
            <span>Lowongan Disimpan</span>
            <span className="my-jobs-count">{savedCount}</span>
          </button>

          <button
            type="button"
            className={activeTab === "applied" ? "active" : ""}
            onClick={() => setActiveTab("applied")}
          >
            <Icon name="briefcase" size={24} />
            <span>Lowongan Dilamar</span>
            <span className="my-jobs-count">{appliedCount}</span>
          </button>
        </div>

        <div className="my-jobs-toolbar">
          <label className="my-jobs-search">
            <Icon name="search" size={24} />
            <input
              type="search"
              placeholder="Cari lowongan berdasarkan posisi, perusahaan, lokasi, atau skill..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <label className="my-jobs-sort">
            <span className="sr-only">Urutkan lowongan</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Urutkan: Terbaru Ditambahkan</option>
              <option value="oldest">Urutkan: Terlama Ditambahkan</option>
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
                        <span className="my-job-match">{score}% Match</span>
                      ) : null}
                    </div>

                    <div className="my-job-tags">
                      <span>{job.catalog_id ? "Katalog Tempa" : "Ditambahkan sendiri"}</span>
                      {job.location ? <span>{job.location}</span> : null}
                      {job.required_skills.slice(0, 4).map((skill) => (
                        <span key={skill}>{skill}</span>
                      ))}
                    </div>

                    {job.description ? (
                      <p className="my-job-description mj-clamp">{job.description}</p>
                    ) : null}

                    <div className="my-job-footer">
                      <span>
                        <Icon name="calendar" size={19} />
                        Ditambahkan {formatDate(job.created_at)}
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
                        {!job.catalog_id ? (
                          <button type="button" onClick={() => setModal({ editing: job })} disabled={busy}>
                            Ubah
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="mj-danger"
                          onClick={() => remove(job)}
                          disabled={busy}
                        >
                          Hapus
                        </button>
                        <Link href={skillAnalysisHref(job.id)}>Analisis kecocokan</Link>
                        {job.catalog_id ? (
                          <Link href={`/job-vacancies/${encodeURIComponent(job.catalog_id)}`}>
                            View Details <span aria-hidden="true">→</span>
                          </Link>
                        ) : job.source_url ? (
                          <a href={job.source_url} target="_blank" rel="noopener noreferrer">
                            Buka sumber <span aria-hidden="true">↗</span>
                          </a>
                        ) : null}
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
                    ? "Simpan lowongan dari Job Vacancies, atau tambahkan lowongan yang kamu temukan sendiri."
                    : "Lowongan yang kamu tandai sudah dilamar akan muncul di sini."}
              </p>
              {search ? (
                <button type="button" onClick={() => setSearch("")}>
                  Hapus pencarian
                </button>
              ) : activeTab === "saved" ? (
                <Link href="/job-vacancies" className="mj-empty-link">
                  Jelajahi Job Vacancies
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
    </main>
  );
}
