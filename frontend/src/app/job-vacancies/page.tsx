"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import UserJobModal from "@/components/jobs/UserJobModal";
import {
  daysUntil,
  deleteMyJob,
  errorText,
  formatDate,
  initialOf,
  listJobs,
  listMyJobs,
  readStoredMatches,
  saveCatalogJob,
  skillAnalysisHref,
  type CuratedJob,
  type PersonalJob,
} from "@/lib/jobs";
import { logout, useSession } from "@/lib/session";
import "./job-vacancies.css";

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
  | "location"
  | "monitor"
  | "calendar"
  | "close";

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
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    location: (
      <>
        <path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z" />
        <circle cx="12" cy="10" r="2.5" />
      </>
    ),
    monitor: (
      <>
        <rect x="3" y="4" width="18" height="13" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    ),
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18M7 14h.01M11 14h.01M15 14h.01M7 17h.01M11 17h.01" />
      </>
    ),
    close: (
      <>
        <path d="m18 6-12 12M6 6l12 12" />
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

const categories = ["All Jobs", "Saved", "Applied", "Closing Soon", "Closed"] as const;
type Category = (typeof categories)[number];
const ALL_LOCATIONS = "All Locations";
const ALL_ORGANIZATIONS = "All Organizations";
const jobsPerPage = 6;

export default function JobVacanciesPage() {
  const session = useSession();
  const router = useRouter();
  const [allJobs, setAllJobs] = useState<CuratedJob[] | null>(null);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  // Lowongan katalog yang sudah ada di My Jobs, dikunci dengan id katalog.
  const [saved, setSaved] = useState<Map<string, PersonalJob>>(new Map());
  const [scores, setScores] = useState<Map<string, number>>(new Map());
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<Category>("All Jobs");
  const [location, setLocation] = useState(ALL_LOCATIONS);
  const [organization, setOrganization] = useState(ALL_ORGANIZATIONS);
  const [page, setPage] = useState(1);
  const [showAnalyze, setShowAnalyze] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!session) return;
    let active = true;
    Promise.all([listJobs(true), listJobs(false), listMyJobs(session.token)])
      .then(([everything, open, mine]) => {
        if (!active) return;
        setAllJobs(everything);
        setOpenIds(new Set(open.map((job) => job.id)));
        const byCatalog = new Map<string, PersonalJob>();
        for (const job of mine) if (job.catalog_id) byCatalog.set(job.catalog_id, job);
        setSaved(byCatalog);
        const stored = readStoredMatches(session.account.id);
        setScores(
          new Map(
            stored
              .filter((item) => item.catalog_id)
              .map((item) => [item.catalog_id as string, item.score]),
          ),
        );
        setLoadError("");
      })
      .catch((error) => {
        if (active) setLoadError(errorText(error));
      });
    return () => {
      active = false;
    };
  }, [session, reload]);

  const locations = useMemo(
    () => [...new Set((allJobs ?? []).map((job) => job.location))].sort(),
    [allJobs],
  );
  const organizations = useMemo(
    () => [...new Set((allJobs ?? []).map((job) => job.organization))].sort(),
    [allJobs],
  );

  const filteredJobs = useMemo(() => {
    const query = search.toLowerCase().trim();
    return (allJobs ?? []).filter((job) => {
      const open = openIds.has(job.id);
      const status = saved.get(job.id)?.status;
      const matchesSearch =
        !query ||
        [job.title, job.organization, job.unit, job.description, ...job.skill_tags].some(
          (value) => value.toLowerCase().includes(query),
        );
      const matchesCategory =
        category === "All Jobs"
          ? open
          : category === "Saved"
            ? status === "saved"
            : category === "Applied"
              ? status === "applied"
              : category === "Closing Soon"
                ? open && daysUntil(job.application_deadline) <= 7
                : !open;
      return (
        matchesSearch &&
        matchesCategory &&
        (location === ALL_LOCATIONS || job.location === location) &&
        (organization === ALL_ORGANIZATIONS || job.organization === organization)
      );
    });
  }, [allJobs, openIds, saved, search, category, location, organization]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / jobsPerPage));
  const currentPage = Math.min(page, totalPages);
  const visibleJobs = filteredJobs.slice(
    (currentPage - 1) * jobsPerPage,
    currentPage * jobsPerPage,
  );

  function changeCategory(value: Category) {
    setCategory(value);
    setPage(1);
  }

  function resetFilters() {
    setSearch("");
    setCategory("All Jobs");
    setLocation(ALL_LOCATIONS);
    setOrganization(ALL_ORGANIZATIONS);
    setPage(1);
  }

  async function toggleSaved(job: CuratedJob) {
    if (!session) return;
    const entry = saved.get(job.id);
    if (
      entry?.status === "applied" &&
      !window.confirm("Lowongan ini sudah ditandai dilamar. Hapus dari My Jobs?")
    ) {
      return;
    }
    setPending(job.id);
    setActionError("");
    try {
      if (entry) {
        await deleteMyJob(session.token, entry.id);
        setSaved((map) => {
          const next = new Map(map);
          next.delete(job.id);
          return next;
        });
      } else {
        const created = await saveCatalogJob(session.token, job.id);
        setSaved((map) => new Map(map).set(job.id, created));
      }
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
              className={item.label === "Job Vacancies" ? "active" : ""}
              aria-current={
                item.label === "Job Vacancies" ? "page" : undefined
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

      <section className="dashboard-main job-vacancies-main">
        <header className="job-page-header">
          <div>
            <h1>Job Vacancies</h1>
            <p>
              Discover job opportunities that match your skills and career
              interests.
            </p>
          </div>

          <button
            className="job-analyze-button"
            type="button"
            onClick={() => setShowAnalyze(true)}
          >
            <Icon name="plus" />
            Analyze a Job
          </button>
        </header>

        <label className="job-search">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Cari posisi, instansi, atau skill..."
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>

        <div className="job-filter-row">
          <div className="job-category-tabs">
            {categories.map((item) => (
              <button
                type="button"
                key={item}
                className={category === item ? "active" : ""}
                onClick={() => changeCategory(item)}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="job-select-filters">
            <label className="job-select">
              <Icon name="location" />
              <select
                value={location}
                onChange={(event) => {
                  setLocation(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter lokasi"
              >
                <option>{ALL_LOCATIONS}</option>
                {locations.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>

            <label className="job-select">
              <Icon name="briefcase" />
              <select
                value={organization}
                onChange={(event) => {
                  setOrganization(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter instansi"
              >
                <option>{ALL_ORGANIZATIONS}</option>
                {organizations.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="job-results-heading">
          <div>
            <h2>Available Jobs</h2>
            <p>{allJobs ? `${filteredJobs.length} lowongan ditemukan` : "Memuat lowongan..."}</p>
          </div>
          {(search ||
            category !== "All Jobs" ||
            location !== ALL_LOCATIONS ||
            organization !== ALL_ORGANIZATIONS) && (
            <button type="button" onClick={resetFilters}>
              Clear filters
            </button>
          )}
        </div>

        {actionError ? (
          <p className="jv-alert" role="alert">
            {actionError}
          </p>
        ) : null}

        <div className="job-list">
          {loadError ? (
            <div className="job-empty-state">
              <h3>Lowongan gagal dimuat</h3>
              <p>{loadError}</p>
              <button type="button" onClick={() => setReload((value) => value + 1)}>
                Coba lagi
              </button>
            </div>
          ) : !allJobs ? (
            <div className="jv-loading" aria-busy="true">
              Memuat lowongan...
            </div>
          ) : visibleJobs.length > 0 ? (
            visibleJobs.map((job) => {
              const status = saved.get(job.id)?.status;
              const score = scores.get(job.id);
              const open = openIds.has(job.id);
              const left = daysUntil(job.application_deadline);
              return (
                <article className="vacancy-card" key={job.id}>
                  <div className="vacancy-company-logo">{initialOf(job.organization)}</div>

                  <div className="vacancy-content">
                    <div className="vacancy-topline">
                      <div>
                        <h3>{job.title}</h3>
                        <p className="vacancy-company">{job.organization}</p>
                      </div>
                      {score !== undefined ? (
                        <span className="vacancy-match">{score}% Match</span>
                      ) : null}
                    </div>

                    <div className="vacancy-tags">
                      <span>{job.location}</span>
                      {job.unit ? <span>{job.unit}</span> : null}
                      {status ? (
                        <span className="jv-status-tag">
                          {status === "applied" ? "Sudah dilamar" : "Disimpan"}
                        </span>
                      ) : null}
                      {!open ? <span className="jv-closed-tag">Ditutup</span> : null}
                    </div>

                    <p className="vacancy-description">{job.description}</p>

                    <div className="vacancy-footer">
                      <span className="vacancy-posted">
                        <Icon name="calendar" />
                        Tenggat {formatDate(job.application_deadline)}
                        {open && left >= 0 && left <= 7 ? ` (${left} hari lagi)` : ""}
                      </span>
                      <div className="jv-card-actions">
                        <button
                          type="button"
                          className={`jv-save-button${status ? " active" : ""}`}
                          onClick={() => toggleSaved(job)}
                          disabled={pending === job.id}
                          aria-pressed={Boolean(status)}
                        >
                          <Icon name="saved" />
                          {pending === job.id ? "..." : status ? "Tersimpan" : "Simpan"}
                        </button>
                        <Link
                          href={`/job-vacancies/${encodeURIComponent(job.id)}`}
                          className="vacancy-details-button"
                        >
                          View Details →
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })
          ) : (
            <div className="job-empty-state">
              <h3>Tidak ada lowongan</h3>
              <p>
                {category === "Saved" || category === "Applied"
                  ? "Belum ada lowongan di kategori ini. Simpan lowongan dari daftar untuk melihatnya di sini."
                  : "Coba ubah kata kunci pencarian atau filter."}
              </p>
              <button type="button" onClick={resetFilters}>
                Reset filters
              </button>
            </div>
          )}
        </div>

        {filteredJobs.length > jobsPerPage && (
          <nav className="job-pagination" aria-label="Job pages">
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={currentPage === 1}
            >
              ‹ <span>Previous</span>
            </button>

            <div className="job-page-numbers">
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (number) => (
                  <button
                    type="button"
                    key={number}
                    className={currentPage === number ? "active" : ""}
                    onClick={() => setPage(number)}
                    aria-current={currentPage === number ? "page" : undefined}
                  >
                    {number}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              onClick={() =>
                setPage((value) => Math.min(totalPages, value + 1))
              }
              disabled={currentPage === totalPages}
            >
              <span>Next</span> ›
            </button>
          </nav>
        )}
      </section>

      {showAnalyze && (
        <UserJobModal
          token={session.token}
          onClose={() => setShowAnalyze(false)}
          onSaved={(job) => router.push(skillAnalysisHref(job.id, true))}
        />
      )}
    </main>
  );
}
