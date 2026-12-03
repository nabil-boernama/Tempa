"use client";

import { useState } from "react";
import "./auth-email.css";
import { ApiError } from "@/lib/api";
import { requestVerificationEmail, type Account } from "@/lib/auth";

const DISMISS_KEY = "tempa.verifyNoticeDismissed";

// Pemberitahuan kecil untuk akun yang emailnya belum terverifikasi. Pasang di halaman yang
// sudah memakai useSession(): <EmailVerificationNotice session={session} />.
// Ditutup hanya untuk tab ini (sessionStorage), jadi muncul lagi di sesi berikutnya.
export function EmailVerificationNotice({
  session,
}: {
  session: { token: string; account: Account };
}) {
  const [dismissed, setDismissed] = useState(
    () => typeof window !== "undefined" && sessionStorage.getItem(DISMISS_KEY) === "1",
  );
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  if (session.account.email_verified || dismissed) return null;

  async function handleResend() {
    setSending(true);
    setMessage("");
    try {
      await requestVerificationEmail(session.token);
      setMessage("Email verifikasi baru sudah dikirim (maksimal sekali per menit).");
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Email gagal dikirim. Coba lagi.");
    } finally {
      setSending(false);
    }
  }

  function handleDismiss() {
    sessionStorage.setItem(DISMISS_KEY, "1");
    setDismissed(true);
  }

  return (
    <div className="auth-verify-notice" role="status">
      <p className="auth-verify-notice-text">
        Email <strong>{session.account.email}</strong> belum terverifikasi. Buka tautan yang kami
        kirim ke kotak masuk kamu.
        {message && <> {message}</>}
      </p>
      <div className="auth-verify-notice-actions">
        <button type="button" onClick={() => void handleResend()} disabled={sending}>
          {sending ? "Mengirim…" : "Kirim ulang"}
        </button>
        <button
          type="button"
          className="auth-verify-notice-dismiss"
          onClick={handleDismiss}
          aria-label="Tutup pemberitahuan"
        >
          ×
        </button>
      </div>
    </div>
  );
}
