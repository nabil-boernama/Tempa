"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "./api";
import { clearToken, fetchAccount, getToken, type Account } from "./auth";

export type Session = { token: string; account: Account };

// Untuk halaman yang wajib login: tanpa token atau dengan token kedaluwarsa,
// pengguna dialihkan ke /login. Mengembalikan null selama sesi belum dicek.
export function useSession(): Session | null {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    let active = true;
    fetchAccount(token)
      .then((account) => {
        if (active) setSession({ token, account });
      })
      .catch((error) => {
        if (!active) return;
        if (error instanceof ApiError && error.status === 401) clearToken();
        router.replace("/login");
      });
    return () => {
      active = false;
    };
  }, [router]);

  return session;
}

// Dipasang di onClick tautan Logout, sebelum tautan membawa pengguna ke /login.
export function logout() {
  clearToken();
}
