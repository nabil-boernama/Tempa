"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthHeading, AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordField } from "@/components/auth/PasswordField";
import { GoogleSignIn } from "@/components/google-sign-in";
import { ApiError } from "@/lib/api";
import { login, loginWithGoogle, saveToken } from "@/lib/auth";

// Figma 2 "Public Login".
export default function LoginPage() {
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
      setMessage(error instanceof ApiError ? error.message : "Gagal masuk. Coba lagi.");
      setSubmitting(false);
    }
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email"));
    const password = String(formData.get("password"));
    void signIn(() => login(email, password), rememberMe);
  }

  return (
    <AuthLayout
      welcomeTitle="Selamat Datang Kembali!"
      welcomeLines={[
        "Perjalanan menuju karier yang lebih baik dimulai di sini.",
        "Masuk dan lanjutkan membangun masa depanmu.",
      ]}
    >
      <AuthHeading
        level={2}
        title="Masuk ke akunmu"
        description="Masukkan data kamu untuk mengakses akun."
      />

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="email">Alamat Email</label>
          <input
            id="email"
            name="email"
            type="email"
            placeholder="Masukkan alamat email kamu"
            autoComplete="email"
            required
          />
        </div>

        <PasswordField
          id="password"
          name="password"
          label="Kata Sandi"
          placeholder="Masukkan kata sandi kamu"
          autoComplete="current-password"
        />

        <div className="auth-options">
          <label className="auth-remember">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
            />
            <span>Ingat saya</span>
          </label>

          <Link href="/forgot-password" className="auth-link">
            Lupa kata sandi?
          </Link>
        </div>

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "Sedang masuk…" : "Masuk"}
        </button>

        {message && (
          <p className="auth-message error" role="alert">
            {message}
          </p>
        )}
      </form>

      <GoogleSignIn
        text="signin_with"
        onCredential={(credential) => void signIn(() => loginWithGoogle(credential), true)}
      />

      <p className="auth-prompt">
        Belum punya akun? <Link href="/register">Daftar</Link>
      </p>
    </AuthLayout>
  );
}
