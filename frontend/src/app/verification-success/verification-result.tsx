"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { getToken, resendVerification, verifyEmail } from "@/lib/auth";

type Result =
  | { status: "verifying" }
  | { status: "success"; signedIn: boolean }
  | { status: "error"; message: string; signedIn: boolean };

// Token verifikasi hanya bisa dipakai sekali. Effect bisa berjalan dua kali (Strict Mode di
// mode dev), jadi satu token hanya dikirim sekali dan hasilnya dipakai ulang.
const attempts = new Map<string, Promise<Result>>();

function verifyOnce(token: string): Promise<Result> {
  let attempt = attempts.get(token);
  if (!attempt) {
    attempt = (async (): Promise<Result> => {
      const signedIn = getToken() !== null;
      if (!token) {
        return {
          status: "error",
          message: "Tautan verifikasi tidak lengkap. Buka tautan dari email kamu.",
          signedIn,
        };
      }
      try {
        await verifyEmail(token);
        return { status: "success", signedIn };
      } catch (error) {
        const message =
          error instanceof ApiError ? error.message : "Verifikasi gagal. Coba lagi.";
        return { status: "error", message, signedIn };
      }
    })();
    attempts.set(token, attempt);
  }
  return attempt;
}

function SuccessIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="24" r="15" stroke="currentColor" strokeWidth="3" />
      <path
        d="M17.5 24.5L22 29L30.5 19.5"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ErrorIcon() {
  return (
    <svg viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="24" cy="24" r="15" stroke="currentColor" strokeWidth="3" />
      <path
        d="M24 16.5V26M24 31.5V31.6"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function VerificationResult({ token }: { token: string }) {
  const [result, setResult] = useState<Result>({ status: "verifying" });
  const [resendMessage, setResendMessage] = useState("");
  const [resendType, setResendType] = useState<"success" | "error">("success");
  const [resending, setResending] = useState(false);

  useEffect(() => {
    let active = true;
    void verifyOnce(token).then((next) => {
      if (active) setResult(next);
    });
    return () => {
      active = false;
    };
  }, [token]);

  async function handleResend() {
    const sessionToken = getToken();
    if (!sessionToken) return;
    setResending(true);
    setResendMessage("");
    try {
      setResendMessage(await resendVerification(sessionToken));
      setResendType("success");
    } catch (error) {
      setResendMessage(
        error instanceof ApiError ? error.message : "Email gagal dikirim. Coba lagi.",
      );
      setResendType("error");
    } finally {
      setResending(false);
    }
  }

  if (result.status === "verifying") {
    return (
      <header className="verification-success-heading">
        <div className="verification-success-copy">
          <h1>Verifying your email…</h1>
          <p role="status">Sedang memverifikasi email kamu, tunggu sebentar.</p>
        </div>
      </header>
    );
  }

  if (result.status === "success") {
    return (
      <>
        <header className="verification-success-heading">
          <div className="verification-success-icon" aria-hidden="true">
            <SuccessIcon />
          </div>
          <div className="verification-success-copy">
            <h1>Email Verified Successfully!</h1>
            <p>Email kamu sudah terverifikasi. Akun TEMPA. kamu siap dipakai.</p>
          </div>
        </header>

        {result.signedIn ? (
          <Link href="/dashboard" className="verification-success-button">
            Continue to Dashboard
          </Link>
        ) : (
          <Link href="/login" className="verification-success-button">
            Continue to Sign In
          </Link>
        )}
      </>
    );
  }

  return (
    <>
      <header className="verification-success-heading">
        <div className="verification-success-icon auth-icon-error" aria-hidden="true">
          <ErrorIcon />
        </div>
        <div className="verification-success-copy">
          <h1>Verification Failed</h1>
          <p role="alert">{result.message}</p>
        </div>
      </header>

      {result.signedIn ? (
        <>
          <button
            type="button"
            className="auth-resend-button"
            onClick={() => void handleResend()}
            disabled={resending}
          >
            {resending ? "Mengirim…" : "Kirim ulang email verifikasi"}
          </button>
          {resendMessage && (
            <p className={`auth-status-text auth-message-${resendType}`} role="status">
              {resendMessage}
            </p>
          )}
          <Link href="/dashboard" className="auth-secondary-link">
            Continue to Dashboard
          </Link>
        </>
      ) : (
        <>
          <p className="auth-status-text">
            Masuk ke akunmu untuk mengirim ulang email verifikasi.
          </p>
          <Link href="/login" className="verification-success-button">
            Sign In to Resend
          </Link>
        </>
      )}
    </>
  );
}
