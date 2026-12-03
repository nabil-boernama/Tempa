"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoogleSignIn } from "@/components/google-sign-in";
import { ApiError } from "@/lib/api";
import {
  VERIFY_SENT_KEY,
  loginWithGoogle,
  register,
  requestVerificationEmail,
  saveToken,
} from "@/lib/auth";

export default function RegisterPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">("error");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function signUp(getToken: () => Promise<string>, next: string) {
    setSubmitting(true);
    setMessage("");
    try {
      saveToken(await getToken(), true);
      router.push(next);
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Pendaftaran gagal. Coba lagi.");
      setMessageType("error");
      setSubmitting(false);
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const formData = new FormData(event.currentTarget);
    const fullName = String(formData.get("fullName") ?? "");
    const email = String(formData.get("email"));
    const password = formData.get("password") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (password.length < 8) {
      setMessage("Password must be at least 8 characters long.");
      setMessageType("error");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Passwords do not match. Please try again.");
      setMessageType("error");
      return;
    }

    // Akun email + kata sandi diarahkan ke /verify-email; akun Google sudah terverifikasi.
    void signUp(async () => {
      const token = await register(email, password, fullName);
      // Backend tidak mengirim email verifikasi otomatis saat daftar. Kegagalan di sini
      // (mis. SMTP belum dikonfigurasi) tidak menggagalkan pendaftaran; /verify-email
      // menyediakan tombol kirim ulang.
      // Hasilnya disimpan supaya /verify-email tidak mengklaim email terkirim bila gagal.
      const sent = await requestVerificationEmail(token).then(
        () => true,
        () => false,
      );
      sessionStorage.setItem(VERIFY_SENT_KEY, sent ? "sent" : "failed");
      return token;
    }, "/verify-email");
  }

  return (
    <main className="login-page">
      {/* Left panel */}
      <section className="login-welcome">
        <Link href="/" className="login-brand">
          TEMPA.
        </Link>

        <div className="welcome-content">
          <h1>Start Your Journey!</h1>
          <p>Create your account and take the next step toward your dream career.</p>
        </div>
      </section>

      {/* Right panel */}
      <section className="login-form-section">
        <div className="login-content register-content">
          <header className="login-heading register-heading">
            <h2>Create an account</h2>
            <p>Enter your details to get started with TEMPA.</p>
          </header>

          <form
            className="login-form register-form"
            onSubmit={handleSubmit}
          >
            {/* Full Name */}
            <div className="login-field">
              <label htmlFor="fullName">Full Name</label>
              <input
                id="fullName"
                name="fullName"
                type="text"
                placeholder="Enter your full name"
                autoComplete="name"
                maxLength={120}
                required
              />
            </div>

            {/* Email */}
            <div className="login-field">
              <label htmlFor="registerEmail">Email Address</label>
              <input
                id="registerEmail"
                name="email"
                type="email"
                placeholder="Enter your email address"
                autoComplete="email"
                required
              />
            </div>

            {/* Password */}
            <div className="login-field">
              <label htmlFor="registerPassword">Password</label>

              <div className="password-input-wrapper">
                <input
                  id="registerPassword"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5.5 0 9 7 9 7a15.7 15.7 0 01-3.1 3.8M6.2 6.2C3.9 7.7 2 12 2 12s3.5 7 10 7a9.8 9.8 0 004-.8" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="login-field">
              <label htmlFor="confirmPassword">Confirm Password</label>

              <div className="password-input-wrapper">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm your password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                >
                  {showConfirmPassword ? (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M3 3l18 18M10.6 10.6a2 2 0 002.8 2.8" />
                      <path d="M9.9 5.2A10.8 10.8 0 0112 5c5.5 0 9 7 9 7a15.7 15.7 0 01-3.1 3.8M6.2 6.2C3.9 7.7 2 12 2 12s3.5 7 10 7a9.8 9.8 0 004-.8" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button type="submit" className="login-submit" disabled={submitting}>
              {submitting ? "Creating account…" : "Create Account"}
            </button>

            {message && (
              <p
                className={`login-message register-message ${messageType}`}
                role="status"
              >
                {message}
              </p>
            )}
          </form>

          <GoogleSignIn
            text="signup_with"
            onCredential={(credential) =>
              void signUp(() => loginWithGoogle(credential), "/dashboard")
            }
          />

          <p className="signup-prompt">
            Already have an account? <Link href="/login">Sign in</Link>
          </p>
        </div>
      </section>
    </main>
  );
}