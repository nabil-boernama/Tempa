import { apiFetch, type ErrorMessages } from "./api";

const TOKEN_KEY = "tempa.token";

type Token = { access_token: string; token_type: string };
// Hasil kiriman email verifikasi saat daftar ("sent"/"failed"), dibaca /verify-email.
export const VERIFY_SENT_KEY = "tempa.verifySent";

export type Role = "user" | "admin" | "super_admin";
export type Account = {
  id: string;
  email: string;
  role: Role;
  full_name: string | null;
  email_verified: boolean;
};

// "Remember me" menyimpan token di localStorage; tanpa itu token hilang saat tab ditutup.
export function saveToken(token: string, remember: boolean) {
  clearToken();
  (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token);
}

export function getToken(): string | null {
  return sessionStorage.getItem(TOKEN_KEY) ?? localStorage.getItem(TOKEN_KEY);
}

export function clearToken() {
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

function postJson<T>(path: string, data: unknown, messages: ErrorMessages) {
  return apiFetch<T>(
    path,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    },
    messages,
  );
}

export async function login(email: string, password: string) {
  return (
    await postJson<Token>("/api/auth/login", { email, password }, {
      401: "Email atau kata sandi salah.",
      422: "Masukkan alamat email yang valid.",
    })
  ).access_token;
}

export async function register(email: string, password: string, fullName?: string) {
  const fullNameValue = fullName?.trim() || undefined;
  return (
    await postJson<Token>("/api/auth/register", { email, password, full_name: fullNameValue }, {
      409: "Email ini sudah terdaftar. Silakan masuk.",
      422: "Masukkan email yang valid dan kata sandi minimal 8 karakter.",
    })
  ).access_token;
}

export async function loginWithGoogle(credential: string) {
  return (
    await postJson<Token>("/api/auth/google", { credential }, {
      401: "Login Google gagal. Coba lagi.",
      403: "Email akun Google kamu belum terverifikasi.",
      409: "Email ini sudah terdaftar dengan kata sandi. Masuk dengan email dan kata sandi.",
      503: "Login Google sedang tidak tersedia. Coba lagi nanti.",
    })
  ).access_token;
}

export function fetchAccount(token: string) {
  return apiFetch<Account>(
    "/api/auth/me",
    { headers: { Authorization: `Bearer ${token}` } },
    { 401: "Sesi kamu sudah berakhir. Silakan masuk lagi." },
  );
}

// Tautan di email berbentuk /verify-email#token=... dan /reset-password#token=...
// (fragment, jadi token tidak ikut terkirim ke server frontend maupun header Referer).

export async function confirmEmailVerification(token: string) {
  await postJson<null>("/api/auth/email-verification/confirm", { token }, {
    400: "Tautan verifikasi tidak valid atau sudah kedaluwarsa.",
    422: "Tautan verifikasi tidak valid atau sudah kedaluwarsa.",
  });
}

// Backend selalu membalas 202 (juga saat dibatasi sekali per menit), jadi pesan sukses netral.
export async function requestVerificationEmail(token: string) {
  await apiFetch<null>(
    "/api/auth/email-verification/request",
    { method: "POST", headers: { Authorization: `Bearer ${token}` } },
    {
      401: "Sesi kamu sudah berakhir. Silakan masuk lagi untuk mengirim ulang email.",
      503: "Layanan email belum dikonfigurasi. Coba lagi nanti.",
    },
  );
}

export async function requestPasswordReset(email: string) {
  await postJson<null>("/api/auth/password-reset/request", { email }, {
    422: "Masukkan alamat email yang valid.",
    503: "Layanan email belum dikonfigurasi. Coba lagi nanti.",
  });
}

export async function resetPassword(token: string, password: string) {
  await postJson<null>("/api/auth/password-reset/confirm", { token, password }, {
    400: "Tautan atur ulang kata sandi tidak valid atau sudah kedaluwarsa. Minta tautan baru.",
    422: "Tautan tidak valid atau kata sandi kurang dari 8 karakter.",
  });
}
