"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { logout } from "@/lib/session";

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

type Job = {
  id: number;
  title: string;
  company: string;
  initial: string;
  type: string;
  location: string;
  workMode: string;
  description: string;
  posted: string;
  match: number;
};

const jobs: Job[] = [
  {
    id: 1,
    title: "UI/UX Design Intern",
    company: "PT Kreatif Digital Indonesia",
    initial: "K",
    type: "Internship",
    location: "Yogyakarta",
    workMode: "Hybrid",
    description:
      "An opportunity to develop user-centered digital products and improve your design skills.",
    posted: "2 days ago",
    match: 85,
  },
  {
    id: 2,
    title: "Frontend Developer Intern",
    company: "PT Teknologi Nusantara",
    initial: "T",
    type: "Internship",
    location: "Indonesia",
    workMode: "Remote",
    description:
      "Join the team to improve your coding and design skills while building modern web applications.",
    posted: "5 days ago",
    match: 78,
  },
  {
    id: 3,
    title: "Software Engineer (Full-time)",
    company: "PT Niagatek Teknologi",
    initial: "N",
    type: "Full-time",
    location: "Yogyakarta",
    workMode: "Office",
    description:
      "A permanent position that offers opportunities to grow your engineering skills.",
    posted: "1 day ago",
    match: 74,
  },
  {
    id: 4,
    title: "Product Design Intern",
    company: "PT Inovasi Digital",
    initial: "I",
    type: "Internship",
    location: "Jakarta",
    workMode: "Hybrid",
    description:
      "Collaborate with product teams to create intuitive and accessible user experiences.",
    posted: "3 days ago",
    match: 72,
  },
  {
    id: 5,
    title: "Junior Web Developer",
    company: "PT Solusi Teknologi",
    initial: "S",
    type: "Full-time",
    location: "Indonesia",
    workMode: "Remote",
    description:
      "Build and maintain responsive web applications with a collaborative engineering team.",
    posted: "4 days ago",
    match: 69,
  },
  {
    id: 6,
    title: "Graphic Designer",
    company: "PT Media Kreatif",
    initial: "M",
    type: "Part-time",
    location: "Yogyakarta",
    workMode: "Office",
    description:
      "Create visual assets and marketing materials for digital campaigns.",
    posted: "6 days ago",
    match: 65,
  },
];

const categories = [
  "All Jobs",
  "Internship",
  "Full-time",
  "Part-time",
  "Remote",
];

export default function JobVacanciesPage() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All Jobs");
  const [location, setLocation] = useState("All Locations");
  const [workMode, setWorkMode] = useState("All Work Modes");
  const [page, setPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [showAnalyze, setShowAnalyze] = useState(false);
  const [jobDescription, setJobDescription] = useState("");

  const filteredJobs = useMemo(() => {
    return jobs.filter((job) => {
      const query = search.toLowerCase();
      const matchesSearch =
        job.title.toLowerCase().includes(query) ||
        job.company.toLowerCase().includes(query) ||
        job.description.toLowerCase().includes(query);

      const matchesCategory =
        category === "All Jobs" ||
        job.type === category ||
        (category === "Remote" && job.workMode === "Remote");

      const matchesLocation =
        location === "All Locations" || job.location === location;

      const matchesWorkMode =
        workMode === "All Work Modes" || job.workMode === workMode;

      return (
        matchesSearch && matchesCategory && matchesLocation && matchesWorkMode
      );
    });
  }, [search, category, location, workMode]);

  const jobsPerPage = 3;
  const totalPages = Math.max(1, Math.ceil(filteredJobs.length / jobsPerPage));
  const currentPage = Math.min(page, totalPages);
  const visibleJobs = filteredJobs.slice(
    (currentPage - 1) * jobsPerPage,
    currentPage * jobsPerPage,
  );

  function changeCategory(value: string) {
    setCategory(value);
    setPage(1);
  }

  function resetFilters() {
    setSearch("");
    setCategory("All Jobs");
    setLocation("All Locations");
    setWorkMode("All Work Modes");
    setPage(1);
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
            placeholder="Search job title, company, or keyword..."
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
                aria-label="Filter by location"
              >
                <option>All Locations</option>
                <option>Yogyakarta</option>
                <option>Jakarta</option>
                <option>Indonesia</option>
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
                aria-label="Filter by work mode"
              >
                <option>All Work Modes</option>
                <option>Remote</option>
                <option>Hybrid</option>
                <option>Office</option>
              </select>
            </label>
          </div>
        </div>

        <div className="job-results-heading">
          <div>
            <h2>Available Jobs</h2>
            <p>{filteredJobs.length} jobs found</p>
          </div>
          {(search ||
            category !== "All Jobs" ||
            location !== "All Locations" ||
            workMode !== "All Work Modes") && (
            <button type="button" onClick={resetFilters}>
              Clear filters
            </button>
          )}
        </div>

        <div className="job-list">
          {visibleJobs.length > 0 ? (
            visibleJobs.map((job) => (
              <article className="vacancy-card" key={job.id}>
                <div className="vacancy-company-logo">{job.initial}</div>

                <div className="vacancy-content">
                  <div className="vacancy-topline">
                    <div>
                      <h3>{job.title}</h3>
                      <p className="vacancy-company">{job.company}</p>
                    </div>
                    <span className="vacancy-match">{job.match}% Match</span>
                  </div>

                  <div className="vacancy-tags">
                    <span>{job.type}</span>
                    <span>{job.location}</span>
                    <span>{job.workMode}</span>
                  </div>

                  <p className="vacancy-description">{job.description}</p>

                  <div className="vacancy-footer">
                    <span className="vacancy-posted">
                      <Icon name="calendar" />
                      Posted {job.posted}
                    </span>
                    <Link
                      href={`/job-vacancies/${job.id}`}
                      className="vacancy-details-button"
                    >
                      View Details →
                    </Link>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="job-empty-state">
              <h3>No jobs found</h3>
              <p>Try changing your search keywords or filters.</p>
              <button type="button" onClick={resetFilters}>
                Reset filters
              </button>
            </div>
          )}
        </div>

        {filteredJobs.length > 0 && (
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

      {selectedJob && (
        <div
          className="job-modal-backdrop"
          onClick={() => setSelectedJob(null)}
        >
          <section
            className="job-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="job-detail-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="job-modal-close"
              onClick={() => setSelectedJob(null)}
              aria-label="Close"
            >
              <Icon name="close" />
            </button>
            <span className="vacancy-match">{selectedJob.match}% Match</span>
            <h2 id="job-detail-title">{selectedJob.title}</h2>
            <p className="vacancy-company">{selectedJob.company}</p>
            <div className="vacancy-tags">
              <span>{selectedJob.type}</span>
              <span>{selectedJob.location}</span>
              <span>{selectedJob.workMode}</span>
            </div>
            <h3>Job Description</h3>
            <p>{selectedJob.description}</p>
            <p className="job-demo-note">
              Demo content — job application integration will be added later.
            </p>
          </section>
        </div>
      )}

      {showAnalyze && (
        <div
          className="job-modal-backdrop"
          onClick={() => setShowAnalyze(false)}
        >
          <section
            className="job-modal job-analyze-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="analyze-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              className="job-modal-close"
              onClick={() => setShowAnalyze(false)}
              aria-label="Close"
            >
              <Icon name="close" />
            </button>
            <h2 id="analyze-title">Analyze a Job</h2>
            <p>Paste a job description to prepare it for skill matching.</p>
            <textarea
              value={jobDescription}
              onChange={(event) => setJobDescription(event.target.value)}
              placeholder="Paste the job description here..."
              rows={7}
            />
            <button
              type="button"
              className="job-analyze-button job-analyze-submit"
              disabled={!jobDescription.trim()}
              onClick={() => {
                setShowAnalyze(false);
                alert(
                  "Job description saved in this demo. AI analysis will be connected later.",
                );
              }}
            >
              Continue
            </button>
            <p className="job-demo-note">
              Demo only — AI analysis is not connected yet.
            </p>
          </section>
        </div>
      )}
    </main>
  );
}