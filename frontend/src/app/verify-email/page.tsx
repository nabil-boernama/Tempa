"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthHeading, AuthLayout } from "@/components/auth/AuthLayout";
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
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/auth/mail-check.svg" alt="" width={48} height={48} />;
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

  let heading = "Verifikasi alamat email kamu";
  let description =
    "Kami sudah mengirim tautan verifikasi. Buka kotak masuk email kamu untuk mengaktifkan akun.";
  if (sendFailed) {
    description =
      "Akunmu sudah dibuat, tetapi email verifikasi belum bisa dikirim. Kamu tetap bisa memakai " +
      "Tempa sekarang dan mengirim ulang tautan verifikasi nanti.";
  }
  if (confirming) {
    heading = "Memverifikasi email kamu…";
    description = "Sedang memverifikasi email kamu, tunggu sebentar.";
  } else if (failed) {
    heading = "Verifikasi gagal";
    description = confirmation.status === "failed" ? confirmation.message : "";
  } else if (verified) {
    description = "Email kamu sudah terverifikasi. Akunmu siap dipakai.";
  }

  return (
    <AuthLayout>
      <AuthHeading
        title={heading}
        description={description}
        descriptionRole={failed ? "alert" : "status"}
        icon={<EmailIcon />}
      />

      {!confirming && (
        <>
          {session.status === "ready" && <p className="auth-email">{session.account.email}</p>}

          {session.status === "ready" && !verified && (
            <>
              <p className="auth-help">
                {failed
                  ? "Minta tautan baru lewat tombol di bawah."
                  : "Belum menerima email? Periksa folder spam, atau kirim ulang tautannya."}
              </p>

              <button
                type="button"
                className="auth-submit"
                onClick={() => void handleResend()}
                disabled={isResending}
              >
                {isResending ? "Mengirim…" : "Kirim Ulang Email Verifikasi"}
              </button>

              {message && (
                <p className={`auth-message ${messageType}`} role="status">
                  {message}
                </p>
              )}
            </>
          )}

          {session.status === "signed-out" && (
            <p className="auth-help">
              {failed
                ? "Masuk ke akunmu untuk meminta tautan verifikasi baru."
                : "Masuk ke akunmu untuk melihat status verifikasi atau mengirim ulang email."}
            </p>
          )}

          <div className="auth-text-links">
            {session.status === "signed-out" ? (
              <Link href="/login" className="auth-text-link">
                Kembali ke halaman Masuk
              </Link>
            ) : (
              <Link href="/dashboard" className="auth-text-link">
                Lanjut ke Dasbor
              </Link>
            )}
          </div>
        </>
      )}
    </AuthLayout>
  );
}
