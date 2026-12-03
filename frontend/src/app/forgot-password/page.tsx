"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";

export default function ForgotPasswordPage() {
  const [message, setMessage] = useState("");

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage(
      "Password reset email functionality is not connected yet."
    );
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

          <form className="forgot-form" onSubmit={handleSubmit}>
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

            <button type="submit" className="login-submit">
              Send Reset Link
            </button>

            {message && (
              <p className="forgot-message" role="status">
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