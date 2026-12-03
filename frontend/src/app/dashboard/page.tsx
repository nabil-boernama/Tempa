"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ApiError } from "@/lib/api";
import { clearToken, fetchAccount, getToken, type Account } from "@/lib/auth";

// Halaman sementara setelah login, sampai dashboard lowongan (#12) siap.
export default function DashboardPage() {
  const router = useRouter();
  const [account, setAccount] = useState<Account | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    fetchAccount(token)
      .then(setAccount)
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) {
          clearToken();
          router.replace("/login");
          return;
        }
        setError(err instanceof ApiError ? err.message : "Couldn't load your account.");
      });
  }, [router]);

  function signOut() {
    clearToken();
    router.replace("/login");
  }

  return (
    <main className="dashboard-page">
      <section className="login-content dashboard-card">
        <Link href="/" className="login-brand">
          TEMPA.
        </Link>
        <header className="login-heading">
          <h2>{account ? "You're signed in" : "Loading your account…"}</h2>
          {account && <p>Signed in as {account.email}</p>}
        </header>
        {error && (
          <p className="login-message register-message error" role="alert">
            {error}
          </p>
        )}
        <button type="button" className="login-submit" onClick={signOut}>
          Sign Out
        </button>
      </section>
    </main>
  );
}
