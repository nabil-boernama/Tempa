"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthHeading, AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordField } from "@/components/auth/PasswordField";
import { GoogleSignIn } from "@/components/google-sign-in";
import { ApiError } from "@/lib/api";
import {
  VERIFY_SENT_KEY,
  loginWithGoogle,
  register,
  requestVerificationEmail,
  saveToken,
} from "@/lib/auth";

// Figma 3 "Public Sign Up".
export default function RegisterPage() {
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
      setMessage("Kata sandi minimal 8 karakter.");
      setMessageType("error");
      return;
    }

    if (password !== confirmPassword) {
      setMessage("Konfirmasi kata sandi tidak cocok. Coba lagi.");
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
    <AuthLayout
      welcomeTitle="Selamat Datang di Tempa."
      welcomeLines={[
        "Mulai perjalananmu menuju karier yang lebih baik.",
        "Buat akunmu sekarang",
        "dan buka peluang karier yang sesuai untukmu.",
      ]}
    >
      <AuthHeading
        level={2}
        title="Buat akunmu"
        description="Isi data kamu untuk memulai."
      />

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="fullName">Nama Lengkap</label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            placeholder="Masukkan nama lengkap kamu"
            autoComplete="name"
            maxLength={120}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="registerEmail">Alamat Email</label>
          <input
            id="registerEmail"
            name="email"
            type="email"
            placeholder="Masukkan alamat email kamu"
            autoComplete="email"
            required
          />
        </div>

        <PasswordField
          id="registerPassword"
          name="password"
          label="Kata Sandi"
          placeholder="Buat kata sandi (minimal 8 karakter)"
          autoComplete="new-password"
          minLength={8}
        />

        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          label="Konfirmasi Kata Sandi"
          placeholder="Ulangi kata sandi kamu"
          autoComplete="new-password"
          minLength={8}
        />

        <button type="submit" className="auth-submit auth-submit-spaced" disabled={submitting}>
          {submitting ? "Membuat akun…" : "Buat Akun"}
        </button>

        {message && (
          <p className={`auth-message ${messageType}`} role="status">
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

      <p className="auth-prompt">
        Sudah punya akun? <Link href="/login">Masuk</Link>
      </p>
    </AuthLayout>
  );
}
