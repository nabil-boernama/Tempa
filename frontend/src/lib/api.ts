export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

// Pesan untuk pengguna dipetakan dari kode status, bukan dari `detail` backend,
// supaya bahasanya konsisten dengan UI (Bahasa Indonesia).
export type ErrorMessages = Partial<Record<number, string>>;

function errorMessage(status: number, messages: ErrorMessages): string {
  const message = messages[status];
  if (message) return message;
  if (status === 422) return "Periksa kembali data yang kamu isi.";
  if (status >= 500) return "Server sedang bermasalah. Coba lagi sebentar lagi.";
  return "Permintaan gagal. Coba lagi.";
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  messages: ErrorMessages = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi lalu coba lagi.", 0);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(errorMessage(response.status, messages), response.status);
  return body as T;
}
