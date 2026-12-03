import { API_URL, ApiError, apiFetch, type ErrorMessages } from "./api";

// Sama dengan CVData/CVSummary/CVDetails di backend (backend/app/api/cv.py).
export type CVData = {
  skills: string[];
  experience: string[];
  education: string[];
};

export type CVSummary = {
  id: string;
  filename: string;
  confirmed: boolean;
  created_at: string;
};

export type CVDetails = CVSummary & { extracted: CVData };

// Batas yang sama dengan backend, supaya kesalahan tertangkap sebelum diunggah.
export const CV_LIMITS = {
  maxPdfBytes: 5 * 1024 * 1024,
  maxPages: 10,
  maxSkills: 80,
  maxSkillLength: 120,
  maxEntries: 30,
  maxEntryLength: 300,
} as const;

const SESSION_EXPIRED = "Sesi kamu sudah berakhir. Silakan masuk lagi.";
const NOT_FOUND = "CV tidak ditemukan. Mungkin sudah dihapus.";

const readMessages: ErrorMessages = { 401: SESSION_EXPIRED, 404: NOT_FOUND };

const uploadMessages: ErrorMessages = {
  401: SESSION_EXPIRED,
  413: "Ukuran PDF maksimal 5 MB.",
  415: "File harus berupa PDF.",
  422:
    "PDF tidak dapat dibaca. Pastikan file berupa PDF berteks (bukan hasil scan), " +
    "tidak dikunci kata sandi, dan maksimal 10 halaman.",
  502: "Ekstraksi atau penyimpanan CV gagal. Coba unggah lagi.",
  503: "Layanan unggah CV sedang tidak tersedia. Coba lagi nanti.",
  504: "Layanan AI terlalu lama merespons. Coba unggah lagi.",
};

const saveMessages: ErrorMessages = {
  ...readMessages,
  422:
    "Periksa kembali isian: maksimal 80 skill (120 karakter per skill) serta " +
    "30 entri pengalaman dan pendidikan (300 karakter per entri).",
};

const fileMessages: ErrorMessages = {
  ...readMessages,
  404: "File CV tidak ditemukan.",
  502: "File CV tidak dapat diambil. Coba lagi.",
  503: "Penyimpanan CV sedang tidak tersedia. Coba lagi nanti.",
};

const deleteMessages: ErrorMessages = {
  ...readMessages,
  502: "File CV gagal dihapus. Coba lagi.",
  503: "Penyimpanan CV sedang tidak tersedia. Coba lagi nanti.",
};

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function fallbackMessage(status: number, messages: ErrorMessages): string {
  return (
    messages[status] ??
    (status >= 500
      ? "Server sedang bermasalah. Coba lagi sebentar lagi."
      : "Permintaan gagal. Coba lagi.")
  );
}

// Validasi sisi klien dengan batas yang sama seperti backend. Mengembalikan
// pesan kesalahan, atau null jika file boleh diunggah.
export async function validateCvFile(file: File): Promise<string | null> {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
  if (!isPdf) return "File harus berupa PDF.";
  if (file.size === 0) return "File PDF kosong.";
  if (file.size > CV_LIMITS.maxPdfBytes) return "Ukuran PDF maksimal 5 MB.";
  const header = new Uint8Array(await file.slice(0, 5).arrayBuffer());
  if (String.fromCharCode(...header) !== "%PDF-") {
    return "File bukan PDF yang valid.";
  }
  return null;
}

export type UploadPhase = { stage: "uploading"; percent: number } | { stage: "extracting" };

// Memakai XMLHttpRequest (bukan fetch) agar progres unggah bisa ditampilkan.
// Setelah file terkirim, backend mengekstrak isi CV dengan Azure OpenAI.
export function uploadCv(
  token: string,
  file: File,
  onPhase: (phase: UploadPhase) => void,
): Promise<CVDetails> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${API_URL}/api/cvs`);
    xhr.setRequestHeader("Authorization", `Bearer ${token}`);
    xhr.responseType = "json";
    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable) return;
      const percent = Math.round((event.loaded / event.total) * 100);
      onPhase(percent >= 100 ? { stage: "extracting" } : { stage: "uploading", percent });
    };
    xhr.upload.onload = () => onPhase({ stage: "extracting" });
    xhr.onload = () => {
      if (xhr.status === 201) resolve(xhr.response as CVDetails);
      else reject(new ApiError(fallbackMessage(xhr.status, uploadMessages), xhr.status));
    };
    xhr.onerror = () =>
      reject(
        new ApiError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.", 0),
      );
    xhr.ontimeout = () =>
      reject(new ApiError("Unggahan terlalu lama. Coba lagi.", 0));
    xhr.timeout = 120_000;
    onPhase({ stage: "uploading", percent: 0 });
    const form = new FormData();
    form.append("file", file, file.name);
    xhr.send(form);
  });
}

export function listCvs(token: string) {
  return apiFetch<CVSummary[]>("/api/cvs", { headers: auth(token) }, readMessages);
}

export function fetchCv(token: string, id: string) {
  return apiFetch<CVDetails>(
    `/api/cvs/${encodeURIComponent(id)}`,
    { headers: auth(token) },
    readMessages,
  );
}

export function saveExtraction(token: string, id: string, data: CVData) {
  return apiFetch<CVDetails>(
    `/api/cvs/${encodeURIComponent(id)}/extraction`,
    {
      method: "PUT",
      headers: { ...auth(token), "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
    saveMessages,
  );
}

export async function deleteCv(token: string, id: string): Promise<void> {
  await apiFetch<null>(
    `/api/cvs/${encodeURIComponent(id)}`,
    { method: "DELETE", headers: auth(token) },
    deleteMessages,
  );
}

// File asli diambil dengan token bearer, jadi tidak bisa memakai tautan biasa.
export async function downloadCvFile(token: string, id: string): Promise<Blob> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/cvs/${encodeURIComponent(id)}/file`, {
      headers: auth(token),
      cache: "no-store",
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.", 0);
  }
  if (!response.ok) {
    throw new ApiError(fallbackMessage(response.status, fileMessages), response.status);
  }
  const data = await response.arrayBuffer();
  return new Blob([data], { type: "application/pdf" });
}
