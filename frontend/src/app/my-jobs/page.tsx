"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent, type ReactNode } from "react";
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

type Job = {
  id: number;
  title: string;
  company: string;
  initial: string;
  type: string;
  location: string;
  workMode: string;
  description: string;
  match: number;
  posted: string;
  order: number;
};

const initialSavedJobs: Job[] = [
  {
    id: 1,
    title: "UI/UX Design Intern",
    company: "PT Kreatif Digital Indonesia",
    initial: "K",
    type: "Internship",
    location: "Yogyakarta",
    workMode: "Hybrid",
    description: "An opportunity to develop user-centered digital products and improve your design skills.",
    match: 85,
    posted: "2 days ago",
    order: 3,
  },
  {
    id: 2,
    title: "Frontend Developer Intern",
    company: "PT Teknologi Nusantara",
    initial: "T",
    type: "Internship",
    location: "Indonesia",
    workMode: "Remote",
    description: "Join the team to improve your coding and design skills.",
    match: 78,
    posted: "5 days ago",
    order: 2,
  },
  {
    id: 3,
    title: "Software Engineer (Full-time)",
    company: "PT Niagatek Teknologi",
    initial: "N",
    type: "Full-time",
    location: "Yogyakarta",
    workMode: "Office",
    description: "A permanent position that offers you a lot of opportunities to improve your skills as an engineer.",
    match: 74,
    posted: "1 day ago",
    order: 1,
  },
];

const initialAppliedJobs: Job[] = [
  {
    id: 4,
    title: "Product Design Intern",
    company: "PT Inovasi Digital",
    initial: "I",
    type: "Internship",
    location: "Jakarta",
    workMode: "Hybrid",
    description: "Collaborate with product teams to create intuitive user experiences.",
    match: 82,
    posted: "Applied 2 days ago",
    order: 2,
  },
  {
    id: 5,
    title: "Junior Web Developer",
    company: "PT Solusi Teknologi",
    initial: "S",
    type: "Full-time",
    location: "Indonesia",
    workMode: "Remote",
    description: "Build and maintain responsive web applications with a collaborative team.",
    match: 76,
    posted: "Applied 5 days ago",
    order: 1,
  },
];

export default function MyJobsPage() {
  const [activeTab, setActiveTab] = useState<"saved" | "applied">("saved");
  const [savedJobs, setSavedJobs] = useState<Job[]>(initialSavedJobs);
  const [appliedJobs] = useState<Job[]>(initialAppliedJobs);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [showAddModal, setShowAddModal] = useState(false);
  const [newJob, setNewJob] = useState({
    title: "",
    company: "",
    location: "",
    type: "Internship",
    workMode: "Hybrid",
  });

  const activeJobs = activeTab === "saved" ? savedJobs : appliedJobs;

  const filteredJobs = useMemo(() => {
    const query = search.toLowerCase().trim();

    return [...activeJobs]
      .filter((job) =>
        [job.title, job.company, job.location].some((value) =>
          value.toLowerCase().includes(query),
        ),
      )
      .sort((a, b) =>
        sort === "oldest" ? a.order - b.order : b.order - a.order,
      );
  }, [activeJobs, search, sort]);

  function addJob(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const job: Job = {
      id: Date.now(),
      title: newJob.title.trim(),
      company: newJob.company.trim(),
      initial: newJob.company.trim().charAt(0).toUpperCase(),
      type: newJob.type,
      location: newJob.location.trim(),
      workMode: newJob.workMode,
      description: "Lowongan ditambahkan secara manual.",
      match: 0,
      posted: "Just added",
      order: Date.now(),
    };

    setSavedJobs((current) => [job, ...current]);
    setActiveTab("saved");
    setSearch("");
    setSort("newest");
    setNewJob({
      title: "",
      company: "",
      location: "",
      type: "Internship",
      workMode: "Hybrid",
    });
    setShowAddModal(false);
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
            <p>Kelola lowongan pekerjaan yang Anda simpan dan tambahkan.</p>
          </div>

          <button
            type="button"
            className="my-jobs-add-button"
            onClick={() => setShowAddModal(true)}
          >
            <Icon name="plus" />
            Tambah Lowongan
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
            <span className="my-jobs-count">{savedJobs.length}</span>
          </button>

          <button
            type="button"
            className={activeTab === "applied" ? "active" : ""}
            onClick={() => setActiveTab("applied")}
          >
            <Icon name="briefcase" size={24} />
            <span>Lowongan Dilamar</span>
            <span className="my-jobs-count">{appliedJobs.length}</span>
          </button>
        </div>

        <div className="my-jobs-toolbar">
          <label className="my-jobs-search">
            <Icon name="search" size={24} />
            <input
              type="search"
              placeholder="Cari lowongan berdasarkan posisi, perusahaan, atau lokasi..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </label>

          <label className="my-jobs-sort">
            <span className="sr-only">Urutkan lowongan</span>
            <select value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Urutkan: Terbaru Disimpan</option>
              <option value="oldest">Urutkan: Terlama Disimpan</option>
            </select>
          </label>
        </div>

        <div className="my-jobs-list">
          {filteredJobs.length > 0 ? (
            filteredJobs.map((job) => (
              <article className="my-job-card" key={job.id}>
                <div className="my-job-logo">
                  {job.initial || <Icon name="building" size={26} />}
                </div>

                <div className="my-job-content">
                  <div className="my-job-heading">
                    <div>
                      <h2>{job.title}</h2>
                      <p>{job.company}</p>
                    </div>
                    <span className="my-job-match">{job.match}% Match</span>
                  </div>

                  <div className="my-job-tags">
                    <span>{job.type}</span>
                    <span>{job.location}</span>
                    <span>{job.workMode}</span>
                  </div>

                  <p className="my-job-description">{job.description}</p>

                  <div className="my-job-footer">
                    <span>
                      <Icon name="calendar" size={19} />
                      {activeTab === "saved" ? `Posted ${job.posted}` : job.posted}
                    </span>
                    <Link href={`/job-vacancies/${job.id}`}>
                      View Details <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </div>
              </article>
            ))
          ) : (
            <div className="my-jobs-empty">
              <Icon name="saved" size={32} />
              <h2>Tidak ada lowongan ditemukan</h2>
              <p>
                {search
                  ? "Coba gunakan kata kunci pencarian yang berbeda."
                  : "Lowongan yang Anda simpan atau lamar akan muncul di sini."}
              </p>
              {search && (
                <button type="button" onClick={() => setSearch("")}>
                  Hapus pencarian
                </button>
              )}
            </div>
          )}
        </div>
      </section>

      {showAddModal && (
        <div className="my-jobs-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <section
            className="my-jobs-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-job-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              className="my-jobs-modal-close"
              onClick={() => setShowAddModal(false)}
              aria-label="Tutup"
            >
              <Icon name="close" />
            </button>

            <h2 id="add-job-title">Tambah Lowongan</h2>
            <p>Masukkan informasi lowongan yang ingin Anda simpan.</p>

            <form onSubmit={addJob}>
              <label>
                Posisi pekerjaan
                <input
                  required
                  value={newJob.title}
                  onChange={(event) =>
                    setNewJob({ ...newJob, title: event.target.value })
                  }
                  placeholder="Contoh: UI/UX Design Intern"
                />
              </label>

              <label>
                Nama perusahaan
                <input
                  required
                  value={newJob.company}
                  onChange={(event) =>
                    setNewJob({ ...newJob, company: event.target.value })
                  }
                  placeholder="Nama perusahaan"
                />
              </label>

              <label>
                Lokasi
                <input
                  required
                  value={newJob.location}
                  onChange={(event) =>
                    setNewJob({ ...newJob, location: event.target.value })
                  }
                  placeholder="Contoh: Yogyakarta"
                />
              </label>

              <div className="my-jobs-modal-row">
                <label>
                  Jenis pekerjaan
                  <select
                    value={newJob.type}
                    onChange={(event) =>
                      setNewJob({ ...newJob, type: event.target.value })
                    }
                  >
                    <option>Internship</option>
                    <option>Full-time</option>
                    <option>Part-time</option>
                    <option>Contract</option>
                  </select>
                </label>

                <label>
                  Sistem kerja
                  <select
                    value={newJob.workMode}
                    onChange={(event) =>
                      setNewJob({ ...newJob, workMode: event.target.value })
                    }
                  >
                    <option>Hybrid</option>
                    <option>Remote</option>
                    <option>Office</option>
                  </select>
                </label>
              </div>

              <button type="submit" className="my-jobs-add-button my-jobs-submit">
                Simpan Lowongan
              </button>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}