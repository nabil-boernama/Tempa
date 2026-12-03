"use client";

import { useState } from "react";
import Link from "next/link";

export default function VerifyEmailPage() {
  const [message, setMessage] = useState("");
  const [isResending, setIsResending] = useState(false);

  // Email ini hanya data contoh untuk tampilan frontend.
  // Nantinya gunakan email dari proses registrasi.
  const email = "yukishafa@emailexample.com";

  function handleResend() {
    setIsResending(true);
    setMessage("");

    // Simulasi frontend, belum terhubung ke API.
    window.setTimeout(() => {
      setIsResending(false);
      setMessage(
        "Verification email functionality is not connected yet."
      );
    }, 500);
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
            <div
              className="verify-email-icon"
              aria-hidden="true"
            >
              <svg viewBox="0 0 48 48">
                <rect
                  x="6"
                  y="10"
                  width="36"
                  height="28"
                  rx="4"
                />
                <path d="m7 13 17 14 17-14" />
              </svg>
            </div>

            <div className="verify-email-heading-copy">
              <h1>Verify your email address</h1>
              <p>
                Please check your inbox to activate your account.
              </p>
            </div>
          </header>

          {/* Registered Email */}
          <p className="verify-email-address">
            {email}
          </p>

          {/* Resend Information */}
          <div className="verify-email-resend-section">
            <p className="verify-email-help">
              Didn’t receive the email? Check your spam folder.
            </p>

            <button
              type="button"
              className="verify-email-resend"
              onClick={handleResend}
              disabled={isResending}
            >
              {isResending
                ? "Sending..."
                : "Resend Verification Email"}
            </button>

            {message && (
              <p
                className="verify-email-message"
                role="status"
              >
                {message}
              </p>
            )}
          </div>

          {/* Back to Login */}
          <Link
            href="/login"
            className="verify-email-back"
          >
            Back to Sign In
          </Link>

        </div>
      </section>
    </main>
  );
}