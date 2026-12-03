"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ApiError } from "./api";
import { clearToken, fetchAccount, getToken, type Account } from "./auth";

export type Session = { token: string; account: Account };

// Sesi terakhir disimpan di memori (hanya di browser) agar navigasi antarhalaman langsung
// menampilkan halaman + sidebar tanpa jeda kosong; akun tetap dicek ulang di latar belakang.
// Ini juga membuat transisi halaman (src/app/template.tsx) punya konten baru untuk dianimasikan.
let cachedSession: Session | null = null;

function cachedFor(): Session | null {
  if (!cachedSession) return null;
  return getToken() === cachedSession.token ? cachedSession : null;
}

// Untuk halaman yang wajib login: tanpa token atau dengan token kedaluwarsa,
// pengguna dialihkan ke /login. Mengembalikan null selama sesi belum dicek.
export function useSession(): Session | null {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(cachedFor);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      cachedSession = null;
      router.replace("/login");
      return;
    }
    let active = true;
    fetchAccount(token)
      .then((account) => {
        if (!active) return;
        cachedSession = { token, account };
        setSession(cachedSession);
      })
      .catch((error) => {
        if (!active) return;
        cachedSession = null;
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
  cachedSession = null;
  clearToken();
}
