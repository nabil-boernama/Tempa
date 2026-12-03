import { apiFetch } from "./api";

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

function postJson<T>(path: string, data: unknown) {
  return apiFetch<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function login(email: string, password: string) {
  return (await postJson<Token>("/api/auth/login", { email, password })).access_token;
}

export async function register(email: string, password: string) {
  return (await postJson<Token>("/api/auth/register", { email, password })).access_token;
}

export async function loginWithGoogle(credential: string) {
  return (await postJson<Token>("/api/auth/google", { credential })).access_token;
}

export function fetchAccount(token: string) {
  return apiFetch<Account>("/api/auth/me", {
    headers: { Authorization: `Bearer ${token}` },
  });
}
