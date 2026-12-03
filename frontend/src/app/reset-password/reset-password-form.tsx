"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { ApiError } from "@/lib/api";
import { resetPassword } from "@/lib/auth";

// token: null selama fragment URL belum terbaca (render server/hidrasi), "" bila tidak ada.
export function ResetPasswordForm({ token }: { token: string | null }) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [linkRejected, setLinkRejected] = useState(false);
  const linkMissing = token === "";
  const linkInvalid = linkMissing || linkRejected;

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    const formData = new FormData(event.currentTarget);
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (password.length < 8) {
      setMessage("Kata sandi minimal 8 karakter.");
      setMessageType("error");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Konfirmasi kata sandi tidak cocok.");
      setMessageType("error");
      return;
    }

    setSubmitting(true);
    setMessage("");
    try {
      await resetPassword(token, password);
      setDone(true);
      setMessage("Kata sandi kamu sudah diubah. Silakan masuk dengan kata sandi baru.");
      setMessageType("success");
    } catch (error) {
      if (error instanceof ApiError && error.status === 400) setLinkRejected(true);
      setMessage(error instanceof ApiError ? error.message : "Permintaan gagal. Coba lagi.");
      setMessageType("error");
    } finally {
      setSubmitting(false);
    }
  }

  const disabled = !token || submitting || done || linkInvalid;
  const shownMessage = linkMissing
    ? "Tautan atur ulang kata sandi tidak lengkap. Buka tautan dari email kamu."
    : message;
  const shownType = linkMissing ? "error" : messageType;

  return (
    <main className="reset-page">
      <section className="reset-welcome">
        <Link href="/" className="reset-brand">
          TEMPA.
        </Link>
      </section>

      <section className="reset-form-section">
        <div className="reset-content">
          <header className="reset-heading">
            <h1>Reset your password</h1>
            <p>Create a new password for your account.</p>
          </header>

          <form className="reset-form" onSubmit={(event) => void handleSubmit(event)}>
            <div className="reset-field">
              <label htmlFor="password">New Password</label>

              <div className="reset-input-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your new password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="reset-password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.2-2.4 3.3M6.2 6.2C3.8 7.7 2.4 10 2 12c1 2.5 4.5 7 10 7 1.1 0 2.2-.2 3.2-.6" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <div className="reset-field">
              <label htmlFor="confirmPassword">Confirm New Password</label>

              <div className="reset-input-wrapper">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your new password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="reset-password-toggle"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5 0 8.5 4.5 9.5 7-.4 1-1.2 2.2-2.4 3.3M6.2 6.2C3.8 7.7 2.4 10 2 12c1 2.5 4.5 7 10 7 1.1 0 2.2-.2 3.2-.6" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="reset-submit" disabled={disabled}>
              {submitting ? "Saving…" : "Reset Password"}
            </button>

            {shownMessage && (
              <p className={`reset-message ${shownType}`} role="status">
                {shownMessage}
              </p>
            )}
          </form>

          {linkInvalid && !done && (
            <Link href="/forgot-password" className="reset-back-link">
              Request a New Link
            </Link>
          )}

          <Link href="/login" className="reset-back-link">
            {done ? "Continue to Sign In" : "Back to Sign In"}
          </Link>
        </div>
      </section>
    </main>
  );
}