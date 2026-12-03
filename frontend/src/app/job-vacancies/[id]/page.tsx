"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState, type ReactNode } from "react";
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

const jobData: Record<string, {
  title: string;
  company: string;
  initial: string;
  type: string;
  location: string;
  workMode: string;
  match: number;
  posted: string;
  responsibilities: string[];
  qualifications: string[];
  skills: string[];
  companyDescription: string;
}> = {
  "1": {
    title: "UI/UX Design Intern",
    company: "PT Kreatif Digital Indonesia",
    initial: "K",
    type: "Internship",
    location: "Yogyakarta",
    workMode: "Hybrid",
    match: 85,
    posted: "2 hari yang lalu",
    responsibilities: [
      "Membuat desain antarmuka pengguna.",
      "Menyusun wireframe dan prototype.",
      "Berkolaborasi dengan tim pengembang.",
    ],
    qualifications: [
      "Memahami dasar UI/UX Design.",
      "Menguasai Figma.",
      "Memahami desain responsif.",
    ],
    skills: [
      "UI/UX Design",
      "Figma",
      "Wireframing",
      "Prototyping",
      "User Research",
      "Design Thinking",
    ],
    companyDescription:
      "PT Kreatif Digital Indonesia merupakan perusahaan yang bergerak di bidang pengembangan produk dan solusi digital.",
  },
  "2": {
    title: "Frontend Developer Intern",
    company: "PT Teknologi Nusantara",
    initial: "T",
    type: "Internship",
    location: "Indonesia",
    workMode: "Remote",
    match: 78,
    posted: "5 hari yang lalu",
    responsibilities: [
      "Mengembangkan antarmuka aplikasi web.",
      "Menerapkan desain responsif.",
      "Berkolaborasi dengan tim desain dan backend.",
    ],
    qualifications: [
      "Memahami HTML, CSS, dan JavaScript.",
      "Memahami dasar React.",
      "Mampu menggunakan Git.",
    ],
    skills: ["HTML", "CSS", "JavaScript", "React", "Git", "Responsive Design"],
    companyDescription:
      "PT Teknologi Nusantara berfokus pada pengembangan produk dan layanan berbasis teknologi.",
  },
  "3": {
    title: "Software Engineer (Full-time)",
    company: "PT Niagatek Teknologi",
    initial: "N",
    type: "Full-time",
    location: "Yogyakarta",
    workMode: "Office",
    match: 74,
    posted: "1 hari yang lalu",
    responsibilities: [
      "Mengembangkan dan memelihara aplikasi perangkat lunak.",
      "Melakukan pengujian dan perbaikan kode.",
      "Bekerja sama dengan tim lintas fungsi.",
    ],
    qualifications: [
      "Memahami dasar pemrograman.",
      "Memahami struktur data dan algoritma.",
      "Mampu bekerja dalam tim.",
    ],
    skills: ["Programming", "Problem Solving", "Git", "Database", "API"],
    companyDescription:
      "PT Niagatek Teknologi merupakan perusahaan teknologi yang mengembangkan solusi perangkat lunak.",
  },
};

export default function JobDetailPage() {
  const params = useParams<{ id: string }>();
  const job = jobData[params.id];
  const [showNotice, setShowNotice] = useState(false);

  if (!job) {
    return (
      <main className="dashboard-page">
        <section className="dashboard-main">
          <h1>Lowongan tidak ditemukan</h1>
          <Link href="/job-vacancies">Kembali ke Job Vacancies</Link>
        </section>
      </main>
    );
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
              <div className="job-detail-company-logo">{job.initial}</div>
              <div>
                <h2>{job.title}</h2>
                <p>{job.company}</p>
                <div className="job-detail-tags">
                  <span>{job.type}</span>
                  <span>{job.location}</span>
                  <span>{job.workMode}</span>
                  <strong>{job.match}% Match</strong>
                </div>
              </div>
            </div>

            <div className="job-company-action">
              <button
                type="button"
                onClick={() => setShowNotice(true)}
                className="job-company-button"
              >
                <Icon name="external" />
                Kunjungi Situs Perusahaan
              </button>
              <div className="job-external-notice">
                <Icon name="alert" />
                <span>
                  Anda akan diarahkan ke situs eksternal untuk melihat informasi dan proses pendaftaran lebih lanjut.
                </span>
              </div>
            </div>
          </div>

          <div className="job-detail-grid">
            <section className="job-detail-card">
              <h3>Deskripsi Pekerjaan</h3>
              <p className="job-detail-muted">
                Penjelasan mengenai posisi pekerjaan.
              </p>

              <h4>Tanggung Jawab</h4>
              <ul>
                {job.responsibilities.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>

              <h4>Kualifikasi</h4>
              <ul>
                {job.qualifications.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="job-detail-card">
              <h3>Ringkasan Lowongan</h3>

              <div className="job-summary-item">
                <span>Jenis pekerjaan</span>
                <strong>{job.type === "Internship" ? "Magang" : job.type}</strong>
              </div>

              <div className="job-summary-item">
                <span>Lokasi</span>
                <strong>{job.location}</strong>
              </div>

              <div className="job-summary-item">
                <span>Sistem kerja</span>
                <strong>{job.workMode}</strong>
              </div>

              <div className="job-summary-item">
                <span>Tanggal diposting</span>
                <strong>{job.posted}</strong>
              </div>
            </section>
          </div>

          <section className="job-detail-card job-detail-extra">
            <h3>Keahlian yang Dibutuhkan</h3>
            <div className="job-skill-tags">
              {job.skills.map((skill) => (
                <span key={skill}>{skill}</span>
              ))}
            </div>

            <h3 className="job-company-description-title">Tentang Perusahaan</h3>
            <p>{job.companyDescription}</p>
          </section>

          <div className="job-detail-back">
            <Link href="/job-vacancies">← Kembali ke Daftar Lowongan</Link>
          </div>
        </div>
      </section>

      {showNotice && (
        <div className="job-modal-backdrop" onClick={() => setShowNotice(false)}>
          <section
            className="job-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="external-notice-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="external-notice-title">Situs perusahaan belum tersedia</h2>
            <p>
              Informasi tautan resmi perusahaan belum dimasukkan. TEMPA membantu
              Anda menemukan informasi lowongan, tetapi proses pendaftaran
              dilakukan melalui situs perusahaan.
            </p>
            <button
              type="button"
              className="job-company-button"
              onClick={() => setShowNotice(false)}
            >
              Mengerti
            </button>
          </section>
        </div>
      )}
    </main>
  );
}