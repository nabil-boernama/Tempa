"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoogleSignIn } from "@/components/google-sign-in";
import { ApiError } from "@/lib/api";
import { login, loginWithGoogle, saveToken } from "@/lib/auth";

export default function LoginPage() {
  // State
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  async function signIn(getToken: () => Promise<string>, remember: boolean) {
    setSubmitting(true);
    setMessage("");
    try {
      saveToken(await getToken(), remember);
      router.push("/dashboard");
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : "Sign-in failed. Please try again.");
      setSubmitting(false);
    }
  }

  // Handle form submission
  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));
    void signIn(() => login(email, password), rememberMe);
  }

  // Login page
  return (
    <main className="login-page">
      {/* Left panel */}
      <section className="login-welcome">
        <Link href="/" className="login-brand">
          TEMPA.
        </Link>

        <div className="welcome-content">
          <h1>Welcome Back!</h1>
          <p>Your journey to a better career starts here.</p>
          <p>Sign in and continue building your future.</p>
        </div>
      </section>

      {/* Right panel */}
      <section className="login-form-section">
        <div className="login-content">
          <header className="login-heading">
            <h2>Sign in to your account</h2>
            <p>Enter your details to access your account.</p>
          </header>

          <form className="login-form" onSubmit={handleSubmit}>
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

            <div className="login-field">
              <label htmlFor="password">Password</label>

              <div className="password-input-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                />

                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={
                    showPassword ? "Hide password" : "Show password"
                  }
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

            <div className="login-options">
              <label className="remember-option">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(event) => setRememberMe(event.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <Link href="/forgot-password" className="forgot-link">
                Forgot password?
              </Link>
            </div>

            <button type="submit" className="login-submit" disabled={submitting}>
              {submitting ? "Signing in…" : "Sign In"}
            </button>

            {message && (
              <p className="login-message register-message error" role="alert">
                {message}
              </p>
            )}
          </form>

          <GoogleSignIn
            text="signin_with"
            onCredential={(credential) =>
              void signIn(() => loginWithGoogle(credential), true)
            }
          />

          <p className="signup-prompt">
            Don’t have an account? <Link href="/register">Sign up</Link>
          </p>
        </div>
      </section>
    </main>
  );
}