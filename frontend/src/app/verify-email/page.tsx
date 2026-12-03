"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import "@/components/auth-email/auth-email.css";
import { useHashToken } from "@/components/auth-email/use-hash-token";
import { ApiError } from "@/lib/api";
import {
  confirmEmailVerification,
  fetchAccount,
  getToken,
  requestVerificationEmail,
  VERIFY_SENT_KEY,
  type Account,
} from "@/lib/auth";

type SessionState =
  | { status: "loading" }
  | { status: "signed-out" }
  | { status: "ready"; token: string; account: Account };

type Confirmation = { status: "pending" } | { status: "failed"; message: string };

async function loadSession(): Promise<SessionState> {
  const token = getToken();
  if (!token) return { status: "signed-out" };
  try {
    return { status: "ready", token, account: await fetchAccount(token) };
  } catch {
    return { status: "signed-out" };
  }
}

// Token verifikasi hanya bisa dipakai sekali, sedangkan effect bisa berjalan dua kali
// (Strict Mode di mode dev). Satu token hanya dikirim sekali dan hasilnya dipakai ulang.
const confirmations = new Map<string, Promise<string | null>>();

function confirmOnce(token: string): Promise<string | null> {
  let attempt = confirmations.get(token);
  if (!attempt) {
    attempt = confirmEmailVerification(token).then(
      () => null,
      (error: unknown) =>
        error instanceof ApiError ? error.message : "Verifikasi gagal. Coba lagi.",
    );
    confirmations.set(token, attempt);
  }
  return attempt;
}

// Hasil kiriman email saat daftar diambil sekali per pemuatan halaman: effect bisa berjalan
// dua kali (Strict Mode), dan muat ulang tidak boleh menampilkan status lama.
let sendResult: string | null | undefined;
function takeSendResult(): string | null {
  if (sendResult === undefined) {
    sendResult = sessionStorage.getItem(VERIFY_SENT_KEY);
    sessionStorage.removeItem(VERIFY_SENT_KEY);
  }
  return sendResult;
}

function EmailIcon() {
  return (
    <div className="verify-email-icon" aria-hidden="true">
      <svg viewBox="0 0 48 48">
        <rect x="6" y="10" width="36" height="28" rx="4" />
        <path d="m7 13 17 14 17-14" />
      </svg>
    </div>
  );
}

export default function VerifyEmailPage() {
  const router = useRouter();
  const linkToken = useHashToken();
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  const [confirmation, setConfirmation] = useState<Confirmation>({ status: "pending" });
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">("success");
  const [isResending, setIsResending] = useState(false);
  const [sendFailed, setSendFailed] = useState(false);

  useEffect(() => {
    let active = true;
    const sendResult = takeSendResult();
    void loadSession().then((next) => {
      if (!active) return;
      setSession(next);
      if (sendResult === "failed") setSendFailed(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Dibuka dari tautan email (/verify-email#token=...): konfirmasi token.
  useEffect(() => {
    if (!linkToken) return;
    let active = true;
    void confirmOnce(linkToken).then((error) => {
      if (!active) return;
      if (error === null) router.replace("/verification-success");
      else setConfirmation({ status: "failed", message: error });
    });
    return () => {
      active = false;
    };
  }, [linkToken, router]);

  async function handleResend() {
    if (session.status !== "ready") return;
    setIsResending(true);
    setMessage("");
    try {
      await requestVerificationEmail(session.token);
      setMessage(
        "Jika belum terverifikasi, email verifikasi baru sudah dikirim. Permintaan dibatasi " +
          "sekali per menit.",
      );
      setMessageType("success");
      setSendFailed(false);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Email gagal dikirim. Coba lagi.");
      setMessageType("error");
    } finally {
      setIsResending(false);
    }
  }

  const verified = session.status === "ready" && session.account.email_verified;
  const confirming = Boolean(linkToken) && confirmation.status === "pending";
  const failed = Boolean(linkToken) && confirmation.status === "failed";

  let heading = "Verify your email address";
  let description =
    "Kami sudah mengirim tautan verifikasi. Buka kotak masuk email kamu untuk mengaktifkan akun.";
  if (sendFailed) {
    description =
      "Akunmu sudah dibuat, tetapi email verifikasi belum bisa dikirim. Kamu tetap bisa memakai " +
      "Tempa sekarang dan mengirim ulang tautan verifikasi nanti.";
  }
  if (confirming) {
    heading = "Verifying your email…";
    description = "Sedang memverifikasi email kamu, tunggu sebentar.";
  } else if (failed) {
    heading = "Verification Failed";
    description = confirmation.status === "failed" ? confirmation.message : "";
  } else if (verified) {
    description = "Email kamu sudah terverifikasi. Akunmu siap dipakai.";
  }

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
            <EmailIcon />
            <div className="verify-email-heading-copy">
              <h1>{heading}</h1>
              <p role={failed ? "alert" : "status"}>{description}</p>
            </div>
          </header>

          {!confirming && (
            <>
              {/* Registered Email */}
              {session.status === "ready" && (
                <p className="verify-email-address">{session.account.email}</p>
              )}

              {/* Resend Information */}
              {session.status === "ready" && !verified && (
                <div className="verify-email-resend-section">
                  <p className="verify-email-help">
                    {failed
                      ? "Minta tautan baru lewat tombol di bawah."
                      : "Belum menerima email? Periksa folder spam, atau kirim ulang tautannya."}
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
                  {failed
                    ? "Masuk ke akunmu untuk meminta tautan verifikasi baru."
                    : "Masuk ke akunmu untuk melihat status verifikasi atau mengirim ulang email."}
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
            </>
          )}
        </div>
      </section>
    </main>
  );
}
