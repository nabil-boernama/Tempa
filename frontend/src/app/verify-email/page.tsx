"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import "@/components/auth-email/auth-email.css";
import { ApiError } from "@/lib/api";
import { fetchAccount, getToken, resendVerification, type Account } from "@/lib/auth";

type SessionState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "ready"; token: string; account: Account };

async function loadSession(): Promise<SessionState> {
  const token = getToken();
  if (!token) return { status: "signed-out" };
  try {
    return { status: "ready", token, account: await fetchAccount(token) };
  } catch {
    return { status: "signed-out" };
  }
}

export default function VerifyEmailPage() {
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">("success");
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    let active = true;
    void loadSession().then((next) => {
      if (active) setSession(next);
    });
    return () => {
      active = false;
    };
  }, []);

  async function handleResend() {
    if (session.status !== "ready") return;
    setIsResending(true);
    setMessage("");
    try {
      setMessage(await resendVerification(session.token));
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof ApiError ? error.message : "Email gagal dikirim. Coba lagi.",
      );
      setMessageType("error");
    } finally {
      setIsResending(false);
    }
  }

  const verified = session.status === "ready" && session.account.email_verified;

  return (
    <main className="verify-email-page">
      {/* Left Panel */}
      <section className="verify-email-welcome">
        <Link href="/" className="verify-email-brand">
          TEMPA.
        </Link>
      </section>

      {/* Right Panel */}
      <section className="verify-email-form-section">
        <div className="verify-email-content">
          {/* Heading */}
          <header className="verify-email-heading">
            <div className="verify-email-icon" aria-hidden="true">
              <svg viewBox="0 0 48 48">
                <rect x="6" y="10" width="36" height="28" rx="4" />
                <path d="m7 13 17 14 17-14" />
              </svg>
            </div>

            <div className="verify-email-heading-copy">
              <h1>Verify your email address</h1>
              <p>
                {verified
                  ? "Email kamu sudah terverifikasi. Akunmu siap dipakai."
                  : "Kami sudah mengirim tautan verifikasi. Buka kotak masuk email kamu untuk mengaktifkan akun."}
              </p>
            </div>
          </header>

          {/* Registered Email */}
          {session.status === "ready" && (
            <p className="verify-email-address">{session.account.email}</p>
          )}
          {session.status === "loading" && (
            <p className="verify-email-help" role="status">
              Memuat data akun…
            </p>
          )}

          {/* Resend Information */}
          {session.status === "ready" && !verified && (
            <div className="verify-email-resend-section">
              <p className="verify-email-help">
                Belum menerima email? Periksa folder spam, atau kirim ulang tautannya.
              </p>

              <button
                type="button"
                className="verify-email-resend"
                onClick={() => void handleResend()}
                disabled={isResending}
              >
                {isResending ? "Mengirim…" : "Kirim ulang"}
              </button>

              {message && (
                <p
                  className={`verify-email-message auth-message-${messageType}`}
                  role="status"
                >
                  {message}
                </p>
              )}
            </div>
          )}

          {session.status === "signed-out" && (
            <p className="verify-email-help">
              Masuk ke akunmu untuk melihat status verifikasi atau mengirim ulang email.
            </p>
          )}

          {session.status === "signed-out" ? (
            <Link href="/login" className="verify-email-back">
              Back to Sign In
            </Link>
          ) : (
            <Link href="/dashboard" className="verify-email-back">
              Continue to Dashboard
            </Link>
          )}
        </div>
      </section>
    </main>
  );
}
