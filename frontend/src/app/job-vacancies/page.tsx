"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { AppSidebar } from "@/components/app-shell/AppSidebar";
import UserJobModal from "@/components/jobs/UserJobModal";
import {
  daysUntil,
  deleteMyJob,
  errorText,
  formatDate,
  initialOf,
  JOB_WORK_MODES,
  jobTags,
  listJobs,
  listMyJobs,
  matchesFromJobs,
  saveCatalogJob,
  skillAnalysisHref,
  type CuratedJob,
  type PersonalJob,
} from "@/lib/jobs";
import { useSession } from "@/lib/session";
import "./job-vacancies.css";

type IconName =
  | "search"
  | "plus"
  | "location"
  | "monitor"
  | "calendar"
  | "saved"
  | "chevronLeft"
  | "chevronRight";

function Icon({ name }: { name: IconName }) {
  const icons: Record<IconName, ReactNode> = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    plus: <path d="M12 5v14M5 12h14" />,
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
    saved: <path d="M6 3h12a2 2 0 0 1 2 2v16l-8-5-8 5V5a2 2 0 0 1 2-2Z" />,
    chevronLeft: <path d="m15 18-6-6 6-6" />,
    chevronRight: <path d="m9 18 6-6-6-6" />,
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

// Chip filter sesuai Figma 12. Tiga jenis pekerjaan + Remote (mode kerja).
const chips = [
  { key: "all", label: "Semua" },
  { key: "Internship", label: "Internship" },
  { key: "Full-time", label: "Full-time" },
  { key: "Part-time", label: "Part-time" },
  { key: "Remote", label: "Remote" },
] as const;
type Chip = (typeof chips)[number]["key"];

const ALL = "";
const jobsPerPage = 6;

// Nomor halaman dengan elipsis: 1 2 3 4 … 8 (Figma 12).
function pageItems(current: number, total: number): (number | "gap")[] {
  if (total <= 7) return Array.from({ length: total }, (_, index) => index + 1);
  const pages = new Set([1, total, current - 1, current, current + 1]);
  if (current <= 4) [2, 3, 4, 5].forEach((page) => pages.add(page));
  if (current >= total - 3) [total - 4, total - 3, total - 2, total - 1].forEach((page) => pages.add(page));
  const sorted = [...pages].filter((page) => page >= 1 && page <= total).sort((a, b) => a - b);
  const items: (number | "gap")[] = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) items.push("gap");
    items.push(page);
  });
  return items;
}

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
  const [chip, setChip] = useState<Chip>("all");
  const [location, setLocation] = useState(ALL);
  const [workMode, setWorkMode] = useState(ALL);
  const [showClosed, setShowClosed] = useState(false);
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
        // Skor hanya dari hasil analisis yang tersimpan di server (last_match My Jobs).
        setScores(
          new Map(
            matchesFromJobs(mine)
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
    () => [...new Set((allJobs ?? []).map((job) => job.location).filter(Boolean))].sort(),
    [allJobs],
  );

  const filteredJobs = useMemo(() => {
    const query = search.toLowerCase().trim();
    return (allJobs ?? []).filter((job) => {
      const matchesSearch =
        !query ||
        [job.title, job.organization, job.unit, job.location, job.description, ...job.skill_tags].some(
          (value) => value.toLowerCase().includes(query),
        );
      const matchesChip =
        chip === "all" ||
        (chip === "Remote" ? job.work_mode === "Remote" : job.employment_type === chip);
      return (
        matchesSearch &&
        matchesChip &&
        (showClosed || openIds.has(job.id)) &&
        (location === ALL || job.location === location) &&
        (workMode === ALL || job.work_mode === workMode)
      );
    });
  }, [allJobs, openIds, search, chip, location, workMode, showClosed]);

  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / jobsPerPage));
  const currentPage = Math.min(page, totalPages);
  const visibleJobs = filteredJobs.slice((currentPage - 1) * jobsPerPage, currentPage * jobsPerPage);
  const filtered =
    search !== "" || chip !== "all" || location !== ALL || workMode !== ALL || showClosed;

  function resetFilters() {
    setSearch("");
    setChip("all");
    setLocation(ALL);
    setWorkMode(ALL);
    setShowClosed(false);
    setPage(1);
  }

  function goToPage(next: number) {
    setPage(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function toggleSaved(job: CuratedJob) {
    if (!session) return;
    const entry = saved.get(job.id);
    if (
      entry?.status === "applied" &&
      !window.confirm("Lowongan ini sudah ditandai dilamar. Hapus dari Lowongan Saya?")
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
      <AppSidebar active="/job-vacancies" role={session.account.role} />

      <section className="dashboard-main job-vacancies-main">
        <header className="job-page-header">
          <div>
            <h1>Lowongan Kerja</h1>
            <p>Temukan peluang pekerjaan yang sesuai dengan kemampuan dan minat kariermu.</p>
          </div>

          <button className="job-analyze-button" type="button" onClick={() => setShowAnalyze(true)}>
            <Icon name="plus" />
            Analisa Lowongan
          </button>
        </header>

        <label className="job-search">
          <Icon name="search" />
          <input
            type="search"
            placeholder="Cari posisi pekerjaan, perusahaan, atau kata kunci..."
            aria-label="Cari lowongan"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>

        <div className="job-filter-row">
          <div className="job-category-tabs" role="group" aria-label="Filter jenis lowongan">
            {chips.map((item) => (
              <button
                type="button"
                key={item.key}
                className={chip === item.key ? "active" : ""}
                aria-pressed={chip === item.key}
                onClick={() => {
                  setChip(item.key);
                  setPage(1);
                }}
              >
                {item.label}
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
                <option value={ALL}>Semua Lokasi</option>
                {locations.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>

            <label className="job-select">
              <Icon name="monitor" />
              <select
                value={workMode}
                onChange={(event) => {
                  setWorkMode(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter mode kerja"
              >
                <option value={ALL}>Semua Mode Kerja</option>
                {JOB_WORK_MODES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="job-results-heading">
          <div>
            <h2>Lowongan yang Tersedia</h2>
            <p>{allJobs ? `${filteredJobs.length} Lowongan Ditemukan` : "Memuat lowongan..."}</p>
          </div>
          <div className="jv-results-tools">
            <label className="jv-closed-toggle">
              <input
                type="checkbox"
                checked={showClosed}
                onChange={(event) => {
                  setShowClosed(event.target.checked);
                  setPage(1);
                }}
              />
              Tampilkan yang sudah ditutup
            </label>
            {filtered ? (
              <button type="button" onClick={resetFilters}>
                Hapus filter
              </button>
            ) : null}
          </div>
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
              const detailHref = `/job-vacancies/${encodeURIComponent(job.id)}`;
              return (
                <article className="vacancy-card" key={job.id}>
                  <div className="vacancy-company-logo" aria-hidden="true">
                    {initialOf(job.organization)}
                  </div>

                  <div className="vacancy-content">
                    <div className="vacancy-topline">
                      <div>
                        <h3>
                          <Link href={detailHref} className="jv-title-link">
                            {job.title}
                          </Link>
                        </h3>
                        <p className="vacancy-company">{job.organization}</p>
                      </div>
                      {score !== undefined ? (
                        <span className="vacancy-match jv-match-plain">{score}% Cocok</span>
                      ) : null}
                    </div>

                    <div className="vacancy-tags">
                      {jobTags(job).map((tag) => (
                        <span key={tag}>{tag}</span>
                      ))}
                      {status ? (
                        <span className="jv-status-tag">
                          {status === "applied" ? "Sudah dilamar" : "Disimpan"}
                        </span>
                      ) : null}
                      {!open ? <span className="jv-closed-tag">Ditutup</span> : null}
                    </div>

                    <p className="vacancy-description jv-clamp">{job.description}</p>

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
                        <Link href={detailHref} className="jv-detail-link">
                          Lihat Detail <span aria-hidden="true">→</span>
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
                {allJobs.length === 0
                  ? "Belum ada lowongan di katalog. Tambahkan lowongan yang kamu temukan lewat Analisa Lowongan."
                  : "Coba ubah kata kunci pencarian atau filter."}
              </p>
              {filtered ? (
                <button type="button" onClick={resetFilters}>
                  Hapus filter
                </button>
              ) : null}
            </div>
          )}
        </div>

        {totalPages > 1 && (
          <nav className="job-pagination" aria-label="Halaman lowongan">
            <button
              type="button"
              onClick={() => goToPage(Math.max(1, currentPage - 1))}
              disabled={currentPage === 1}
            >
              <Icon name="chevronLeft" />
              <span>Sebelumnya</span>
            </button>

            <div className="job-page-numbers">
              {pageItems(currentPage, totalPages).map((item, index) =>
                item === "gap" ? (
                  <span className="jv-page-gap" key={`gap-${index}`} aria-hidden="true">
                    …
                  </span>
                ) : (
                  <button
                    type="button"
                    key={item}
                    className={currentPage === item ? "active" : ""}
                    onClick={() => goToPage(item)}
                    aria-current={currentPage === item ? "page" : undefined}
                    aria-label={`Halaman ${item}`}
                  >
                    {item}
                  </button>
                ),
              )}
            </div>

            <button
              type="button"
              onClick={() => goToPage(Math.min(totalPages, currentPage + 1))}
              disabled={currentPage === totalPages}
            >
              <span>Berikutnya</span>
              <Icon name="chevronRight" />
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
