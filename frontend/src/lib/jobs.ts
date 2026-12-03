import { ApiError, apiFetch, type ErrorMessages } from "./api";

// Sama dengan EmploymentType/WorkMode di backend (backend/app/api/jobs.py) dan preferensi profil.
// String kosong berarti belum diketahui.
export const EMPLOYMENT_TYPES = ["Internship", "Full-time", "Part-time", "Freelance", "Kontrak"] as const;
export const JOB_WORK_MODES = ["Office", "Hybrid", "Remote"] as const;
export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
export type JobWorkMode = (typeof JOB_WORK_MODES)[number];

type JobTagFields = { employment_type: string; location: string; work_mode: string };

/** Tag kartu lowongan sesuai Figma 12/14/16: jenis pekerjaan, lokasi, mode kerja. */
export function jobTags(job: JobTagFields): string[] {
  return [job.employment_type, job.location, job.work_mode].filter(Boolean);
}

// Nama jenis pekerjaan dalam Bahasa Indonesia untuk teks ringkasan (tag tetap memakai nilai aslinya).
const EMPLOYMENT_TYPE_LABELS: Record<EmploymentType, string> = {
  Internship: "Magang",
  "Full-time": "Penuh waktu",
  "Part-time": "Paruh waktu",
  Freelance: "Freelance",
  Kontrak: "Kontrak",
};

export function employmentTypeLabel(type: string) {
  return EMPLOYMENT_TYPE_LABELS[type as EmploymentType] ?? (type || "Belum diketahui");
}

// Sama dengan JobListing di backend (backend/app/api/jobs.py).
export type CuratedJob = {
  id: string;
  title: string;
  organization: string;
  unit: string;
  location: string;
  description: string;
  skill_tags: string[];
  skill_basis: "curator" | "posting";
  application_opens: string;
  application_deadline: string;
  source_url: string;
  verified_on: string;
  employment_type: EmploymentType;
  work_mode: JobWorkMode | "";
};

export type JobStatus = "saved" | "applied";

// Sama dengan JobInput/JobDetails di backend (backend/app/api/personal_jobs.py).
export type PersonalJobInput = {
  title: string;
  organization: string;
  location: string;
  description: string;
  required_skills: string[];
  source_url: string | null;
  employment_type: EmploymentType | "";
  work_mode: JobWorkMode | "";
  status: JobStatus;
};

export type PersonalJob = PersonalJobInput & {
  id: string;
  created_at: string;
  // Terisi bila lowongan disimpan dari katalog kurasi.
  catalog_id: string | null;
  // Hasil matching terakhir yang disimpan backend; null bila belum dianalisis atau lowongan diubah.
  last_match: SavedMatch | null;
};

export type JobExtraction = Omit<PersonalJobInput, "status">;

// Sama dengan MatchResult di backend (backend/app/api/matching.py).
export type MatchResult = {
  score: number;
  semantic_similarity: number;
  skill_overlap: number;
  matched_skills: string[];
  missing_skills: string[];
  recommendations: string[];
};

// Sama dengan CVSummary/CVDetails di backend (backend/app/api/cv.py).
export type CvSummary = { id: string; filename: string; confirmed: boolean; created_at: string };
export type CvDetails = CvSummary & {
  extracted: { skills: string[]; experience: string[]; education: string[] };
};

// Sama dengan ReportDetails di backend (backend/app/api/jobs.py).
export type JobReport = {
  job_id: string;
  reporter_email: string;
  reporter_name: string | null;
  catalog_id: string | null;
  title: string;
  description: string;
  source_url: string | null;
  reason: string;
  resolved: boolean;
  created_at: string;
};

const SESSION_EXPIRED = "Sesi kamu sudah berakhir. Silakan masuk lagi.";
const JOB_MESSAGES: ErrorMessages = {
  401: SESSION_EXPIRED,
  404: "Lowongan tidak ditemukan atau sudah tidak tersedia.",
};

function send<T>(
  token: string | null,
  path: string,
  method = "GET",
  body?: unknown,
  messages: ErrorMessages = JOB_MESSAGES,
) {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";
  return apiFetch<T>(
    path,
    { method, headers, body: body === undefined ? undefined : JSON.stringify(body) },
    messages,
  );
}

const enc = encodeURIComponent;

// Katalog kurasi (publik).
export function listJobs(includeArchived = false) {
  return send<CuratedJob[]>(null, `/api/jobs${includeArchived ? "?include_archived=true" : ""}`);
}

export function getJob(id: string) {
  return send<CuratedJob>(null, `/api/jobs/${enc(id)}`);
}

// My Jobs: lowongan pribadi (disimpan dari katalog atau ditambahkan sendiri).
export function listMyJobs(token: string) {
  return send<PersonalJob[]>(token, "/api/my-jobs");
}

export function getMyJob(token: string, id: string) {
  return send<PersonalJob>(token, `/api/my-jobs/${enc(id)}`);
}

// Mengembalikan entri yang sudah ada bila lowongan katalog ini pernah disimpan (status tidak diubah).
export function saveCatalogJob(token: string, catalogId: string, status: JobStatus = "saved") {
  return send<PersonalJob>(token, `/api/my-jobs/from-catalog/${enc(catalogId)}`, "POST", {
    status,
  });
}

export function setMyJobStatus(token: string, id: string, status: JobStatus) {
  return send<PersonalJob>(token, `/api/my-jobs/${enc(id)}/status`, "PATCH", { status });
}

export function deleteMyJob(token: string, id: string) {
  return send<null>(token, `/api/my-jobs/${enc(id)}`, "DELETE");
}

const INPUT_MESSAGES: ErrorMessages = {
  ...JOB_MESSAGES,
  422: "Periksa isian: posisi wajib diisi, deskripsi maksimal 5.000 karakter, skill maksimal 30, tautan harus valid.",
};

export function createMyJob(token: string, job: PersonalJobInput) {
  return send<PersonalJob>(token, "/api/my-jobs", "POST", job, INPUT_MESSAGES);
}

export function updateMyJob(token: string, id: string, job: PersonalJobInput) {
  return send<PersonalJob>(token, `/api/my-jobs/${enc(id)}`, "PUT", job, INPUT_MESSAGES);
}

export function extractJob(token: string, input: { text: string } | { source_url: string }) {
  return send<JobExtraction>(token, "/api/my-jobs/extract", "POST", input, {
    401: SESSION_EXPIRED,
    422: "Lowongan tidak terbaca dari sumber ini. Gunakan tautan HTTPS publik, atau tempel teks lowongan (minimal 25 karakter).",
    502: "Server AI Azure sedang gangguan sementara (sudah dicoba ulang otomatis). Lowongan belum diekstrak; coba lagi.",
    503: "Layanan AI sedang penuh atau belum aktif di server. Coba lagi sebentar.",
    504: "Layanan AI tidak merespons tepat waktu. Coba lagi.",
  });
}

export function matchMyJob(token: string, id: string, cvId: string) {
  return send<MatchResult>(
    token,
    `/api/my-jobs/${enc(id)}/match`,
    "POST",
    { cv_id: cvId },
    {
      ...JOB_MESSAGES,
      409: "Konfirmasi hasil ekstraksi CV kamu terlebih dahulu.",
      422: "Lengkapi deskripsi dan skill lowongan, serta hasil ekstraksi CV, sebelum analisis.",
      502: "Server AI Azure sedang gangguan sementara (sudah dicoba ulang otomatis). Kecocokan belum dihitung; coba lagi.",
      503: "Layanan AI sedang penuh atau belum aktif di server. Coba lagi sebentar.",
      504: "Layanan AI tidak merespons tepat waktu. Coba lagi.",
    },
  );
}

export function reportMyJob(token: string, id: string, reason: string) {
  return send<null>(token, `/api/my-jobs/${enc(id)}/report`, "POST", { reason }, {
    ...JOB_MESSAGES,
    409: "Lowongan ini sudah kamu laporkan dan sedang ditinjau admin.",
    422: "Tulis alasan laporan (maksimal 1.000 karakter).",
  });
}

// Moderasi laporan (admin dan super admin).
const ADMIN_MESSAGES: ErrorMessages = {
  401: SESSION_EXPIRED,
  403: "Akunmu tidak punya akses ke fitur ini.",
  404: "Laporan tidak ditemukan. Muat ulang halaman.",
};

export function listJobReports(token: string, resolved: boolean) {
  return send<JobReport[]>(
    token,
    `/api/admin/job-reports?resolved=${resolved}`,
    "GET",
    undefined,
    ADMIN_MESSAGES,
  );
}

export function setReportResolved(token: string, jobId: string, resolved: boolean) {
  return send<{ resolved: boolean }>(
    token,
    `/api/admin/job-reports/${enc(jobId)}`,
    "PATCH",
    { resolved },
    ADMIN_MESSAGES,
  );
}

// CV.
export function listCvs(token: string) {
  return send<CvSummary[]>(token, "/api/cvs");
}

export function getCv(token: string, id: string) {
  return send<CvDetails>(token, `/api/cvs/${enc(id)}`);
}

// CV terkonfirmasi terbaru (daftar dari backend sudah urut terbaru dulu), atau null.
export async function latestConfirmedCv(token: string): Promise<CvDetails | null> {
  const cvs = await listCvs(token);
  const latest = cvs.find((cv) => cv.confirmed);
  return latest ? getCv(token, latest.id) : null;
}

// Hasil matching terakhir per lowongan, disimpan backend di My Jobs (last_match).
export type SavedMatch = MatchResult & { cv_id: string; analyzed_at: string };

export type StoredMatch = SavedMatch & {
  job_id: string;
  catalog_id: string | null;
  title: string;
  organization: string;
};

// Daftar hasil analisis dari data My Jobs, terbaru dulu.
export function matchesFromJobs(jobs: PersonalJob[]): StoredMatch[] {
  return jobs
    .filter((job) => job.last_match)
    .map((job) => ({
      ...(job.last_match as SavedMatch),
      job_id: job.id,
      catalog_id: job.catalog_id,
      title: job.title,
      organization: job.organization,
    }))
    .sort((a, b) => b.analyzed_at.localeCompare(a.analyzed_at));
}

export function normalizeSkill(skill: string) {
  return skill.normalize("NFKC").toLocaleLowerCase("id-ID").split(/\s+/).filter(Boolean).join(" ");
}

export function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  if (value.length === 10) {
    // Tanggal kalender (YYYY-MM-DD): tampilkan apa adanya tanpa pergeseran zona waktu.
    const day = new Date(`${value}T00:00:00`);
    if (Number.isNaN(day.getTime())) return value;
    return day.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  }
  // Waktu dari backend tanpa zona (SQLite) adalah UTC; tampilkan dalam WIB.
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(" ", "T")}Z`;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// Sisa hari sampai tenggat (tanggal YYYY-MM-DD, zona waktu lokal browser).
export function daysUntil(deadline: string) {
  const end = new Date(`${deadline}T23:59:59`);
  return Math.floor((end.getTime() - Date.now()) / 86_400_000);
}

export function initialOf(name: string) {
  return name.trim().charAt(0).toUpperCase() || "?";
}

export function errorText(error: unknown) {
  return error instanceof ApiError ? error.message : "Terjadi kesalahan. Coba lagi.";
}

// run=true: Skill Analysis langsung menjalankan analisis bila lowongan itu belum punya hasil.
export function skillAnalysisHref(myJobId: string, run = false) {
  return `/skill-analysis?job=${enc(myJobId)}${run ? "&run=1" : ""}`;
}
