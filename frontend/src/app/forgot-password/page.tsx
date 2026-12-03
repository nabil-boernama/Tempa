"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import "@/components/auth-email/auth-email.css";
import { ApiError } from "@/lib/api";
import { requestPasswordReset } from "@/lib/auth";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();

    setSubmitting(true);
    setMessage("");
    try {
      await requestPasswordReset(email);
      // Pesan sengaja sama untuk email terdaftar maupun tidak.
      setMessage(
        "Jika email tersebut terdaftar dengan kata sandi, kami sudah mengirim tautan untuk " +
          "mengatur ulang kata sandi. Periksa kotak masuk dan folder spam. Tautan berlaku 30 menit.",
      );
      setMessageType("success");
    } catch (error) {
      setMessage(
        error instanceof ApiError ? error.message : "Permintaan gagal. Coba lagi.",
      );
      setMessageType("error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="forgot-page">
      {/* Left Panel */}
      <section className="forgot-welcome">
        <Link href="/" className="forgot-brand">
          TEMPA.
        </Link>
      </section>

      {/* Right Panel */}
      <section className="forgot-form-section">
        <div className="forgot-content">
          <header className="forgot-heading">
            <h1>Forgot your password?</h1>
            <p>
              Enter your email address and we’ll send you a link to reset
              your password.
            </p>
          </header>

          <form className="forgot-form" onSubmit={(event) => void handleSubmit(event)}>
            <div className="login-field">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                name="email"
                type="email"
                placeholder="Enter your email address"
                autoComplete="email"
                required
              />
            </div>

            <button type="submit" className="login-submit" disabled={submitting}>
              {submitting ? "Sending…" : "Send Reset Link"}
            </button>

            {message && (
              <p
                className={`forgot-message${messageType === "error" ? " auth-message-error" : ""}`}
                role="status"
              >
                {message}
              </p>
            )}
          </form>

          <Link href="/login" className="back-to-login">
            Back to Sign In
          </Link>
        </div>
      </section>
    </main>
  );
}