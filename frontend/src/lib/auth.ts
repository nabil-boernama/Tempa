import { apiFetch, type ErrorMessages } from "./api";

const TOKEN_KEY = "tempa.token";

type Token = { access_token: string; token_type: string };
export type Account = { id: string; email: string };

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
      401: "Incorrect email or password.",
      422: "Please enter a valid email address.",
    })
  ).access_token;
}

export async function register(email: string, password: string) {
  return (
    await postJson<Token>("/api/auth/register", { email, password }, {
      409: "This email is already registered. Sign in instead.",
      422: "Please enter a valid email address and a password of at least 8 characters.",
    })
  ).access_token;
}

export async function loginWithGoogle(credential: string) {
  return (
    await postJson<Token>("/api/auth/google", { credential }, {
      401: "Google sign-in failed. Please try again.",
      403: "Your Google email address is not verified.",
      409: "This email is already registered with a password. Sign in with your email and password.",
      503: "Google sign-in is not available right now. Please try again later.",
    })
  ).access_token;
}

export function fetchAccount(token: string) {
  return apiFetch<Account>(
    "/api/auth/me",
    { headers: { Authorization: `Bearer ${token}` } },
    { 401: "Your session has expired. Please sign in again." },
  );
}
