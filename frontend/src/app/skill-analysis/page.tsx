"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import UserJobModal from "@/components/jobs/UserJobModal";
import {
  errorText,
  formatDate,
  listCvs,
  listJobs,
  listMyJobs,
  getCv,
  matchMyJob,
  normalizeSkill,
  pruneStoredMatches,
  saveCatalogJob,
  skillAnalysisHref,
  storeMatch,
  type CuratedJob,
  type CvDetails,
  type PersonalJob,
  type StoredMatch,
} from "@/lib/jobs";
import { logout, useSession } from "@/lib/session";
import "./skill-analysis.css";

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
  | "calendar"
  | "building"
  | "mic";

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
    calendar: (
      <>
        <rect x="3" y="5" width="18" height="16" rx="2" />
        <path d="M7 3v4M17 3v4M3 10h18M7 14h.01M11 14h.01M15 14h.01M7 17h.01M11 17h.01" />
      </>
    ),
    building: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2M10 21v-3h4v3" />
      </>
    ),
    mic: (
      <>
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6" />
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
  { label: "Job Vacancies", href: "/job-vacancies", icon: "briefcase" as const },
  { label: "My Jobs", href: "/my-jobs", icon: "saved" as const },
  { label: "Skill Analysis", href: "/skill-analysis", icon: "chart" as const },
  { label: "Mock Interview", href: "/mock-interview", icon: "interview" as const },
  { label: "Interview History", href: "/interview-history", icon: "history" as const },
];


type CvState =
  | { kind: "loading" }
  | { kind: "none" }
  | { kind: "unconfirmed" }
  | { kind: "ready"; cv: CvDetails }
  | { kind: "error"; message: string };

const CATALOG_PREFIX = "catalog:";

// Backend tidak memberi kategori skill. Skill non-teknis dikenali dari daftar kata kunci ini;
// sisanya dianggap teknis.
const SOFT_SKILL_WORDS = [
  "komunikasi",
  "communication",
  "kerja sama",
  "kerjasama",
  "teamwork",
  "kolaborasi",
  "collaboration",
  "kepemimpinan",
  "leadership",
  "problem solving",
  "pemecahan masalah",
  "berpikir kritis",
  "critical thinking",
  "manajemen waktu",
  "time management",
  "presentasi",
  "public speaking",
  "negosiasi",
  "adaptasi",
  "adaptability",
  "kreativitas",
  "creativity",
  "interpersonal",
  "empati",
  "inisiatif",
  "teliti",
  "ketelitian",
  "detail",
  "organisasi",
  "mandiri",
];

function isSoftSkill(skill: string) {
  const text = normalizeSkill(skill);
  return SOFT_SKILL_WORDS.some((word) => text.includes(word));
}

function scoreBadge(score: number) {
  if (score >= 75) return { label: "Perkembangan Baik", tone: "good" };
  if (score >= 50) return { label: "Cukup Sesuai", tone: "fair" };
  return { label: "Perlu Ditingkatkan", tone: "low" };
}

function SaIcon({ name }: { name: "refresh" | "target" | "check" | "growth" | "book" }) {
  const paths: Record<typeof name, ReactNode> = {
    refresh: (
      <>
        <path d="M20 11a8 8 0 0 0-14.9-3.9L3 9" />
        <path d="M3 4v5h5M4 13a8 8 0 0 0 14.9 3.9L21 15" />
        <path d="M21 20v-5h-5" />
      </>
    ),
    target: (
      <>
        <circle cx="12" cy="12" r="8" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="12" cy="12" r="0.5" />
      </>
    ),
    check: (
      <>
        <path d="M9 11l3 3 8-8" />
        <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" />
      </>
    ),
    growth: (
      <>
        <path d="M3 17l6-6 4 4 8-8" />
        <path d="M14 7h7v7" />
      </>
    ),
    book: (
      <>
        <path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5Z" />
        <path d="M8 7h7M8 11h5" />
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
      {paths[name]}
    </svg>
  );
}

function Sidebar() {
  return (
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
            className={item.label === "Skill Analysis" ? "active" : ""}
            aria-current={item.label === "Skill Analysis" ? "page" : undefined}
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
}

type SkillRow = { name: string; state: "matched" | "missing" | "cv" };

function SkillAnalysis() {
  const session = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedJob = searchParams.get("job") ?? "";
  const autoRun = searchParams.get("run") === "1";
  const autoRan = useRef(false);

  const [myJobs, setMyJobs] = useState<PersonalJob[] | null>(null);
  const [catalog, setCatalog] = useState<CuratedJob[]>([]);
  const [cvState, setCvState] = useState<CvState>({ kind: "loading" });
  const [history, setHistory] = useState<StoredMatch[]>([]);
  const [selected, setSelected] = useState("");
  const [loadError, setLoadError] = useState("");
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [skillTab, setSkillTab] = useState<"technical" | "soft">("technical");
  const [showAllRecommendations, setShowAllRecommendations] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    if (!session) return;
    let active = true;
    Promise.all([listMyJobs(session.token), listJobs(false)])
      .then(([mine, open]) => {
        if (!active) return;
        setMyJobs(mine);
        setCatalog(open);
        setHistory(pruneStoredMatches(session.account.id, new Set(mine.map((job) => job.id))));
        setLoadError("");
      })
      .catch((error) => {
        if (active) setLoadError(errorText(error));
      });
    listCvs(session.token)
      .then(async (cvs) => {
        const latest = cvs.find((cv) => cv.confirmed);
        if (!latest) {
          if (active) setCvState({ kind: cvs.length ? "unconfirmed" : "none" });
          return;
        }
        const cv = await getCv(session.token, latest.id);
        if (active) setCvState({ kind: "ready", cv });
      })
      .catch((error) => {
        if (active) setCvState({ kind: "error", message: errorText(error) });
      });
    return () => {
      active = false;
    };
  }, [session, reload]);

  // Pilihan awal: dari ?job=, atau analisis terakhir, atau lowongan pertama di My Jobs.
  const selection = selected || requestedJob || history[0]?.job_id || myJobs?.[0]?.id || "";

  const savedCatalogIds = useMemo(
    () => new Set((myJobs ?? []).map((job) => job.catalog_id).filter(Boolean)),
    [myJobs],
  );
  const unsavedCatalog = catalog.filter((job) => !savedCatalogIds.has(job.id));
  const selectedJob = myJobs?.find((job) => job.id === selection) ?? null;
  const result = history.find((item) => item.job_id === selection) ?? null;
  const canRun =
    cvState.kind === "ready" &&
    Boolean(selection) &&
    (Boolean(selectedJob) || selection.startsWith(CATALOG_PREFIX));

  async function analyze() {
    if (!session || cvState.kind !== "ready" || !selection) return;
    setRunning(true);
    setRunError("");
    try {
      let job = selectedJob;
      if (!job && selection.startsWith(CATALOG_PREFIX)) {
        job = await saveCatalogJob(session.token, selection.slice(CATALOG_PREFIX.length));
        const created = job;
        setMyJobs((current) => [
          created,
          ...(current ?? []).filter((item) => item.id !== created.id),
        ]);
      }
      if (!job) return;
      const match = await matchMyJob(session.token, job.id, cvState.cv.id);
      const stored: StoredMatch = {
        ...match,
        job_id: job.id,
        catalog_id: job.catalog_id,
        title: job.title,
        organization: job.organization,
        cv_id: cvState.cv.id,
        analyzed_at: new Date().toISOString(),
      };
      storeMatch(session.account.id, stored);
      setHistory((current) => [stored, ...current.filter((item) => item.job_id !== job.id)]);
      setSelected(job.id);
      setShowAllRecommendations(false);
      router.replace(skillAnalysisHref(job.id), { scroll: false });
    } catch (error) {
      setRunError(errorText(error));
    } finally {
      setRunning(false);
    }
  }

  // Datang dari tombol "Analisis kecocokan": jalankan sekali bila lowongan ini belum punya hasil.
  useEffect(() => {
    if (!autoRun || autoRan.current || !canRun || result || running) return;
    if (selection !== requestedJob) return;
    autoRan.current = true;
    void Promise.resolve().then(analyze);
  });

  if (!session) return null;

  const saved = (myJobs ?? []).filter((job) => job.status === "saved");
  const applied = (myJobs ?? []).filter((job) => job.status === "applied");
  const cvReady = cvState.kind === "ready";
  const cvSkills = cvReady ? cvState.cv.extracted.skills : [];
  const outdated = result && cvReady && result.cv_id !== cvState.cv.id;

  // Daftar "Tingkat Penguasaan": skill lowongan (dikuasai / perlu ditingkatkan) lalu skill
  // lain dari CV. Tanpa hasil analisis, hanya skill dari CV yang ditampilkan.
  const requiredKeys = new Set(
    result ? [...result.matched_skills, ...result.missing_skills].map(normalizeSkill) : [],
  );
  const rows: SkillRow[] = [
    ...(result?.matched_skills ?? []).map((name) => ({ name, state: "matched" as const })),
    ...(result?.missing_skills ?? []).map((name) => ({ name, state: "missing" as const })),
    ...cvSkills
      .filter((name) => !requiredKeys.has(normalizeSkill(name)))
      .map((name) => ({ name, state: "cv" as const })),
  ];
  const technicalRows = rows.filter((row) => !isSoftSkill(row.name));
  const softRows = rows.filter((row) => isSoftSkill(row.name));
  const visibleRows = skillTab === "technical" ? technicalRows : softRows;

  const recommendations = result
    ? result.missing_skills.map((skill, index) => ({
        skill,
        text: result.recommendations[index] ?? `Latih ${skill} melalui proyek kecil.`,
      }))
    : [];
  const shownRecommendations = showAllRecommendations
    ? recommendations
    : recommendations.slice(0, 3);
  const badge = result ? scoreBadge(result.score) : null;

  return (
    <main className="dashboard-page">
      <Sidebar />

      <section className="dashboard-main sa-main">
        <header className="sa-header">
          <div>
            <h1>Skill Analysis</h1>
            <p>
              Kenali kemampuan yang kamu miliki dan temukan keahlian yang perlu dikembangkan untuk
              mencapai tujuan karirmu.
            </p>
          </div>
          <button
            type="button"
            className="sa-primary"
            onClick={analyze}
            disabled={running || !canRun}
            title={!cvReady ? "Konfirmasi CV di My CV terlebih dahulu" : undefined}
          >
            <SaIcon name="refresh" />
            {running ? "Menganalisis..." : result ? "Analisis Ulang CV" : "Analisis CV"}
          </button>
        </header>

        {cvState.kind === "none" || cvState.kind === "unconfirmed" ? (
          <div className="sa-notice" role="status">
            <strong>
              {cvState.kind === "none"
                ? "Kamu belum mengunggah CV."
                : "Hasil ekstraksi CV kamu belum dikonfirmasi."}
            </strong>
            <span>
              Analisis kemampuan memakai skill, pengalaman, dan pendidikan dari CV yang sudah kamu
              periksa dan konfirmasi.
            </span>
            <Link href="/my-cv">Buka My CV →</Link>
          </div>
        ) : null}
        {cvState.kind === "error" ? (
          <p className="sa-error" role="alert">
            Data CV gagal dimuat: {cvState.message}
          </p>
        ) : null}

        {loadError ? (
          <div className="sa-card">
            <p className="sa-error" role="alert">
              {loadError}
            </p>
            <button
              type="button"
              className="sa-secondary"
              onClick={() => setReload((value) => value + 1)}
            >
              Coba lagi
            </button>
          </div>
        ) : !myJobs ? (
          <div className="sa-card sa-muted" aria-busy="true">
            Memuat lowongan...
          </div>
        ) : (
          <section className="sa-card sa-picker" aria-label="Pilih lowongan">
            <div className="sa-picker-row">
              <label htmlFor="sa-job">Dibandingkan dengan lowongan</label>
              <select
                id="sa-job"
                value={selection}
                onChange={(event) => {
                  setSelected(event.target.value);
                  setRunError("");
                  setShowAllRecommendations(false);
                }}
              >
                {!selection ? <option value="">Pilih lowongan...</option> : null}
                {saved.length > 0 ? (
                  <optgroup label="Disimpan">
                    {saved.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title}
                        {job.organization ? ` — ${job.organization}` : ""}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {applied.length > 0 ? (
                  <optgroup label="Sudah dilamar">
                    {applied.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title}
                        {job.organization ? ` — ${job.organization}` : ""}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {unsavedCatalog.length > 0 ? (
                  <optgroup label="Katalog Tempa (akan disimpan ke My Jobs)">
                    {unsavedCatalog.map((job) => (
                      <option key={job.id} value={`${CATALOG_PREFIX}${job.id}`}>
                        {job.title} — {job.organization}
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {requestedJob && !selectedJob && !requestedJob.startsWith(CATALOG_PREFIX) ? (
                  <option value={requestedJob} disabled>
                    Lowongan tidak ditemukan
                  </option>
                ) : null}
              </select>
              <button type="button" className="sa-secondary" onClick={() => setShowAdd(true)}>
                + Lowongan sendiri
              </button>
            </div>
            <p className="sa-muted">
              {cvReady ? (
                <>
                  CV: <strong>{cvState.cv.filename}</strong> (dikonfirmasi).{" "}
                </>
              ) : null}
              {result
                ? `Analisis terakhir ${formatDate(result.analyzed_at)}. Skor = 60% kemiripan isi CV dan lowongan + 40% skill yang terpenuhi.`
                : selectedJob && selectedJob.required_skills.length === 0
                  ? "Lowongan ini belum punya daftar skill. Tambahkan skill lewat My Jobs agar bisa dianalisis."
                  : "Belum ada hasil analisis untuk lowongan ini. Klik Analisis CV."}
              {myJobs.length === 0 && unsavedCatalog.length === 0 ? (
                <>
                  {" "}
                  Simpan lowongan dari <Link href="/job-vacancies">Job Vacancies</Link> terlebih
                  dahulu.
                </>
              ) : null}
            </p>
            {outdated ? (
              <p className="sa-warning">
                Hasil ini dihitung dengan CV lama. Klik &quot;Analisis Ulang CV&quot; untuk memakai CV
                terbaru.
              </p>
            ) : null}
            {runError ? (
              <p className="sa-error" role="alert">
                {runError}
              </p>
            ) : null}
          </section>
        )}

        <section className="sa-stats" aria-label="Ringkasan kemampuan">
          <article className="sa-stat">
            <span className="sa-stat-icon">
              <SaIcon name="target" />
            </span>
            <h2>Skor Kemampuan</h2>
            <div className="sa-stat-value">
              <strong>{result ? `${result.score}%` : "–"}</strong>
              {badge ? <span className={`sa-badge ${badge.tone}`}>{badge.label}</span> : null}
            </div>
            <p>{result ? `Untuk ${result.title}` : "Belum dianalisis"}</p>
          </article>
          <article className="sa-stat">
            <span className="sa-stat-icon">
              <SaIcon name="check" />
            </span>
            <h2>Kemampuan Teridentifikasi</h2>
            <div className="sa-stat-value">
              <strong>{cvReady ? cvSkills.length : "–"}</strong>
            </div>
            <p>Dari CV-mu</p>
          </article>
          <article className="sa-stat">
            <span className="sa-stat-icon">
              <SaIcon name="growth" />
            </span>
            <h2>Kemampuan Perlu Ditingkatkan</h2>
            <div className="sa-stat-value">
              <strong>{result ? result.missing_skills.length : "–"}</strong>
            </div>
            <p>Direkomendasikan</p>
          </article>
        </section>

        <section className="sa-card" aria-labelledby="sa-skills-title">
          <h2 id="sa-skills-title">Kemampuan Saya</h2>
          <div className="sa-tabs" role="tablist" aria-label="Jenis kemampuan">
            <button
              type="button"
              role="tab"
              aria-selected={skillTab === "technical"}
              className={skillTab === "technical" ? "active" : ""}
              onClick={() => setSkillTab("technical")}
            >
              Kemampuan Teknis ({technicalRows.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={skillTab === "soft"}
              className={skillTab === "soft" ? "active" : ""}
              onClick={() => setSkillTab("soft")}
            >
              Kemampuan Non-teknis ({softRows.length})
            </button>
          </div>

          <h3>Tingkat Penguasaan</h3>
          {visibleRows.length > 0 ? (
            <ul className="sa-levels">
              {visibleRows.map((row) => (
                <li key={`${row.state}-${row.name}`}>
                  <div className="sa-level-head">
                    <span>{row.name}</span>
                    <span className={`sa-level-label ${row.state}`}>
                      {row.state === "matched"
                        ? "Dikuasai"
                        : row.state === "missing"
                          ? "Perlu ditingkatkan"
                          : "Ada di CV"}
                    </span>
                  </div>
                  <div className={`sa-level-track ${row.state}`} aria-hidden="true">
                    <span />
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="sa-muted">
              {cvReady
                ? "Belum ada kemampuan di kategori ini."
                : "Konfirmasi CV untuk melihat kemampuanmu."}
            </p>
          )}
          <p className="sa-muted sa-footnote">
            &quot;Dikuasai&quot; berarti skill lowongan tercantum di CV terkonfirmasi. Kategori teknis dan
            non-teknis dikelompokkan otomatis dari nama skill.
          </p>
        </section>

        <section className="sa-recommend" aria-labelledby="sa-recommend-title" id="sa-recommendations">
          <div className="sa-section-heading">
            <h2 id="sa-recommend-title">Rekomendasi Pengembangan</h2>
            {recommendations.length > 3 && !showAllRecommendations ? (
              <span className="sa-muted">3 dari {recommendations.length} rekomendasi</span>
            ) : null}
          </div>
          {recommendations.length > 0 ? (
            <div className="sa-recommend-grid">
              {shownRecommendations.map((item) => (
                <article className="sa-recommend-card" key={item.skill}>
                  <span className="sa-stat-icon">
                    <SaIcon name="book" />
                  </span>
                  <h3>{item.skill}</h3>
                  <p className={showAllRecommendations ? "" : "sa-clamp"}>{item.text}</p>
                  <span className="sa-meta">Dibutuhkan untuk {result?.title}</span>
                  <button
                    type="button"
                    className="sa-link"
                    onClick={() => setShowAllRecommendations((value) => !value)}
                  >
                    {showAllRecommendations ? "Ringkas ←" : "Lihat Rekomendasi →"}
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <p className="sa-card sa-muted">
              {result
                ? "Semua skill yang diminta lowongan ini sudah ada di CV-mu. Lanjutkan dengan latihan wawancara."
                : "Rekomendasi muncul setelah kamu menganalisis CV terhadap satu lowongan."}
            </p>
          )}
        </section>

        {history.length > 1 ? (
          <section className="sa-card">
            <h3>Analisis sebelumnya</h3>
            <p className="sa-muted">Tersimpan di perangkat ini.</p>
            <ul className="sa-history">
              {history.map((item) => (
                <li key={item.job_id}>
                  <button
                    type="button"
                    className={item.job_id === selection ? "active" : ""}
                    onClick={() => setSelected(item.job_id)}
                  >
                    <span>{item.title}</span>
                    <strong>{item.score}%</strong>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </section>

      {showAdd ? (
        <UserJobModal
          token={session.token}
          onClose={() => setShowAdd(false)}
          onSaved={(job) => {
            setShowAdd(false);
            setMyJobs((current) => [job, ...(current ?? [])]);
            setSelected(job.id);
          }}
        />
      ) : null}
    </main>
  );
}

export default function SkillAnalysisPage() {
  return (
    <Suspense fallback={null}>
      <SkillAnalysis />
    </Suspense>
  );
}
