"use client";

import { useState, type SubmitEvent } from "react";
import Link from "next/link";
import { AuthHeading, AuthLayout } from "@/components/auth/AuthLayout";
import { PasswordField } from "@/components/auth/PasswordField";
import { ApiError } from "@/lib/api";
import { resetPassword } from "@/lib/auth";

// Figma 5 "Reset Password".
// token: null selama fragment URL belum terbaca (render server/hidrasi), "" bila tidak ada.
export function ResetPasswordForm({ token }: { token: string | null }) {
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
    <AuthLayout>
      <AuthHeading
        title="Atur ulang kata sandi"
        description="Buat kata sandi baru untuk akunmu."
      />

      <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
        <PasswordField
          id="password"
          name="password"
          label="Kata Sandi Baru"
          placeholder="Masukkan kata sandi baru"
          autoComplete="new-password"
          minLength={8}
        />

        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          label="Konfirmasi Kata Sandi Baru"
          placeholder="Ulangi kata sandi baru"
          autoComplete="new-password"
          minLength={8}
        />

        <button type="submit" className="auth-submit" disabled={disabled}>
          {submitting ? "Menyimpan…" : "Atur Ulang Kata Sandi"}
        </button>

        {shownMessage && (
          <p className={`auth-message ${shownType}`} role="status">
            {shownMessage}
          </p>
        )}
      </form>

      <div className="auth-text-links">
        {linkInvalid && !done && (
          <Link href="/forgot-password" className="auth-text-link">
            Minta Tautan Baru
          </Link>
        )}

        <Link href="/login" className="auth-text-link">
          {done ? "Lanjut ke halaman Masuk" : "Kembali ke halaman Masuk"}
        </Link>
      </div>
    </AuthLayout>
  );
}
