import { ApiError, apiFetch, API_URL, type ErrorMessages } from "./api";

// Sama dengan skema di backend/app/api/interview_sessions.py dan interview.py.
export type AspectKey =
  "structure" | "relevance" | "technical_depth" | "measurable_results" | "fluency";

export type AspectFeedback = { score: number; feedback: string };

export type AnswerEvaluation = {
  score: number;
  assessed_aspects: number;
  aspects: Record<Exclude<AspectKey, "fluency">, AspectFeedback> & {
    fluency: AspectFeedback | null;
  };
};

export type Question = { number: number; text: string };

export type Turn = Question & { transcript: string; evaluation: AnswerEvaluation };

export type ReportCard = {
  overall_score: number;
  // Berisi kunci aspek (mis. "structure"), bukan kalimat.
  strengths: AspectKey[];
  focus_areas: AspectKey[];
  aspect_averages: Partial<Record<AspectKey, number>>;
};

export type SessionSummary = {
  id: string;
  job_title: string;
  // Salinan data lowongan asal saat sesi dibuat; kosong untuk posisi yang diketik sendiri.
  organization: string;
  location: string;
  employment_type: string;
  work_mode: string;
  catalog_id: string | null;
  personal_job_id: string | null;
  created_at: string;
  answered: number;
  total_questions: number;
  overall_score: number | null;
};

export type SessionDetails = SessionSummary & {
  next_question: Question | null;
  answers: Turn[];
  report_card: ReportCard | null;
};

type CVSummary = { id: string; filename: string; confirmed: boolean; created_at: string };

export const ASPECT_LABELS: Record<AspectKey, string> = {
  structure: "Struktur",
  relevance: "Relevansi",
  technical_depth: "Kedalaman Teknis",
  measurable_results: "Hasil Terukur",
  fluency: "Kelancaran",
};

export const ASPECT_ORDER: AspectKey[] = [
  "structure",
  "relevance",
  "technical_depth",
  "measurable_results",
  "fluency",
];

export function isComplete(session: SessionSummary): boolean {
  return session.answered >= session.total_questions;
}

const SESSION_EXPIRED = "Sesi kamu sudah berakhir. Silakan masuk lagi.";
const NOT_FOUND = "Sesi wawancara tidak ditemukan.";
const AI_MESSAGES: ErrorMessages = {
  401: SESSION_EXPIRED,
  502: "Server AI Azure sedang gangguan sementara (sudah dicoba ulang otomatis). Coba lagi sebentar.",
  503: "Layanan AI sedang penuh atau belum aktif di server. Coba lagi sebentar.",
  504: "Layanan AI terlalu lama merespons. Coba lagi.",
};

function auth(token: string): HeadersInit {
  return { Authorization: `Bearer ${token}` };
}

function sessionPath(id: string): string {
  return `/api/interviews/sessions/${encodeURIComponent(id)}`;
}

// CV terbaru yang sudah dikonfirmasi dipakai sebagai konteks pertanyaan.
export async function fetchConfirmedCv(token: string): Promise<CVSummary | null> {
  const cvs = await apiFetch<CVSummary[]>(
    "/api/cvs",
    { headers: auth(token) },
    { 401: SESSION_EXPIRED },
  );
  return cvs.find((cv) => cv.confirmed) ?? null;
}

export function createSession(
  token: string,
  input: {
    job_title: string;
    job_description: string;
    cv_id: string | null;
    catalog_id?: string | null;
    personal_job_id?: string | null;
  },
) {
  return apiFetch<SessionDetails>(
    "/api/interviews/sessions",
    {
      method: "POST",
      headers: { ...auth(token), "Content-Type": "application/json" },
      body: JSON.stringify(input),
    },
    {
      ...AI_MESSAGES,
      404: "CV atau lowongan tidak ditemukan. Muat ulang halaman lalu coba lagi.",
      409: "Konfirmasi hasil ekstraksi CV terlebih dahulu di halaman My CV.",
      422: "Isi posisi yang dituju (maksimal 200 karakter) dan deskripsi maksimal 3.500 karakter.",
      502: "AI belum berhasil menyusun pertanyaan (server Azure gangguan atau format jawabannya tidak valid). Coba lagi.",
    },
  );
}

export function fetchSessions(token: string) {
  return apiFetch<SessionSummary[]>(
    "/api/interviews/sessions?limit=100",
    { headers: auth(token) },
    { 401: SESSION_EXPIRED },
  );
}

export function fetchSession(token: string, id: string) {
  return apiFetch<SessionDetails>(
    sessionPath(id),
    { headers: auth(token) },
    { 401: SESSION_EXPIRED, 404: NOT_FOUND, 422: NOT_FOUND },
  );
}

const ANSWER_MESSAGES: ErrorMessages = {
  ...AI_MESSAGES,
  404: NOT_FOUND,
  409: "Pertanyaan ini sudah dijawab. Muat ulang sesi untuk melanjutkan.",
  422: "Jawaban wajib diisi (maksimal 5.000 karakter).",
  502: "Server AI Azure sedang gangguan sementara (sudah dicoba ulang otomatis). Jawabanmu belum dinilai tetapi tidak hilang; klik Kirim jawaban lagi.",
};

export function submitAnswer(token: string, id: string, number: number, transcript: string) {
  return apiFetch<SessionDetails>(
    `${sessionPath(id)}/answers/${number}`,
    {
      method: "PUT",
      headers: { ...auth(token), "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
    },
    ANSWER_MESSAGES,
  );
}

export async function transcribeRecording(token: string, audio: Blob): Promise<string> {
  const form = new FormData();
  const type = audio.type.split(";")[0] || "audio/webm";
  const extension = type.split("/")[1] ?? "webm";
  form.append("file", new File([audio], `jawaban.${extension}`, { type }));
  const result = await apiFetch<{ text: string }>(
    "/api/speech/transcriptions",
    { method: "POST", headers: auth(token), body: form },
    {
      ...AI_MESSAGES,
      401: SESSION_EXPIRED,
      413: "Rekaman terlalu panjang (maksimal 5 MiB). Rekam jawaban yang lebih singkat.",
      415: "Format rekaman tidak didukung browser ini. Silakan ketik jawabanmu.",
      422: "Suara tidak terdeteksi atau rekaman kosong. Coba rekam ulang, atau ketik jawabanmu.",
      502: "Rekaman gagal ditranskrip. Coba rekam lagi atau ketik jawabanmu.",
      503: "Fitur jawaban suara belum aktif di server ini. Silakan ketik jawabanmu.",
      504: "Transkripsi terlalu lama. Coba lagi atau ketik jawabanmu.",
    },
  );
  return result.text;
}

// Memperbaiki salah dengar istilah teknis di transkrip suara (isi jawaban tidak diubah).
export async function cleanupTranscript(
  token: string,
  id: string,
  number: number,
  transcript: string,
): Promise<string> {
  const result = await apiFetch<{ transcript: string }>(
    `${sessionPath(id)}/answers/${number}/transcript-cleanup`,
    {
      method: "POST",
      headers: { ...auth(token), "Content-Type": "application/json" },
      body: JSON.stringify({ transcript }),
    },
  );
  return result.transcript;
}

// Respons audio pertanyaan berupa MP3, bukan JSON, jadi tidak lewat apiFetch.
export async function fetchQuestionAudio(token: string, id: string, number: number) {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${sessionPath(id)}/questions/${number}/audio`, {
      headers: auth(token),
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.", 0);
  }
  if (!response.ok) {
    const message =
      response.status === 503
        ? "Fitur bacakan pertanyaan belum aktif di server ini. Silakan baca teksnya."
        : "Pertanyaan gagal dibacakan. Silakan baca teksnya.";
    throw new ApiError(message, response.status);
  }
  return response.blob();
}

export function errorText(error: unknown, fallback: string): string {
  return error instanceof ApiError ? error.message : fallback;
}

const wibFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

// Backend menyimpan waktu dalam UTC; SQLite mengirimnya tanpa zona waktu.
function parseUtc(iso: string): Date {
  const hasZone = /([zZ]|[+-]\d{2}:?\d{2})$/.test(iso);
  return new Date(hasZone ? iso : `${iso.replace(" ", "T")}Z`);
}

export function formatWib(iso: string): string {
  return `${wibFormat.format(parseUtc(iso))} WIB`;
}

const wibDateFormat = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Tanggal saja (WIB), mis. "30 Nov 2026". */
export function formatDateWib(iso: string): string {
  return wibDateFormat.format(parseUtc(iso));
}
