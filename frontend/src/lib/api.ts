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
// supaya bahasanya mengikuti UI (Inggris).
export type ErrorMessages = Partial<Record<number, string>>;

function errorMessage(status: number, messages: ErrorMessages): string {
  const message = messages[status];
  if (message) return message;
  if (status === 422) return "Please check the details you entered and try again.";
  if (status >= 500) return "Something went wrong on our side. Please try again in a moment.";
  return "Request failed. Please try again.";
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
    throw new ApiError("Can't reach the server. Check your connection and try again.", 0);
  }
  const body = await response.json().catch(() => null);
  if (!response.ok) throw new ApiError(errorMessage(response.status, messages), response.status);
  return body as T;
}
