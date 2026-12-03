"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { AuthHeading, AuthLayout } from "@/components/auth/AuthLayout";
import { ApiError } from "@/lib/api";
import { requestPasswordReset } from "@/lib/auth";

// Figma 4 "Forgot Password".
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
      // Termasuk 503 saat SMTP belum dikonfigurasi: pesan dari backend ditampilkan apa adanya.
      setMessage(error instanceof ApiError ? error.message : "Permintaan gagal. Coba lagi.");
      setMessageType("error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <AuthHeading
        title="Lupa kata sandi?"
        description="Masukkan alamat email kamu dan kami akan mengirim tautan untuk mengatur ulang kata sandi."
      />

      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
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

        <button type="submit" className="auth-submit" disabled={submitting}>
          {submitting ? "Mengirim…" : "Kirim Tautan Atur Ulang"}
        </button>

        {message && (
          <p className={`auth-message ${messageType}`} role="status">
            {message}
          </p>
        )}
      </form>

      <div className="auth-text-links">
        <Link href="/login" className="auth-text-link">
          Kembali ke halaman Masuk
        </Link>
      </div>
    </AuthLayout>
  );
}
