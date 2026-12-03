"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiError } from "@/lib/api";
import { ROLE_LABELS, isAdmin } from "@/lib/admin";
import { requestPasswordReset, requestVerificationEmail } from "@/lib/auth";
import { logout, useSession } from "@/lib/session";
import "./settings.css";
import { AppSidebar } from "@/components/app-shell/AppSidebar";

type Notice = { kind: "success" | "error"; text: string } | null;

export default function SettingsPage() {
  const session = useSession();
  const [verifyNotice, setVerifyNotice] = useState<Notice>(null);
  const [resetNotice, setResetNotice] = useState<Notice>(null);
  const [busy, setBusy] = useState<"verify" | "reset" | null>(null);

  if (!session) return null;
  const { account, token } = session;

  async function sendVerification() {
    setBusy("verify");
    setVerifyNotice(null);
    try {
      await requestVerificationEmail(token);
      setVerifyNotice({
        kind: "success",
        text: "Tautan verifikasi dikirim. Periksa kotak masuk atau folder spam.",
      });
    } catch (error) {
      setVerifyNotice({
        kind: "error",
        text: error instanceof ApiError ? error.message : "Email verifikasi gagal dikirim.",
      });
    } finally {
      setBusy(null);
    }
  }

  async function sendReset() {
    setBusy("reset");
    setResetNotice(null);
    try {
      await requestPasswordReset(account.email);
      setResetNotice({
        kind: "success",
        text: `Tautan ganti kata sandi dikirim ke ${account.email}.`,
      });
    } catch (error) {
      setResetNotice({
        kind: "error",
        text: error instanceof ApiError ? error.message : "Tautan gagal dikirim.",
      });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="dashboard-page">
      <AppSidebar active="/settings" role={session?.account.role} />

      <section className="dashboard-main st-main">
        <header className="st-heading">
          <h1>Pengaturan</h1>
          <p>Kelola akun, keamanan, dan akses Tempa-mu.</p>
        </header>

        <section className="st-card">
          <h2>Akun</h2>
          <dl className="st-list">
            <div>
              <dt>Nama</dt>
              <dd>{account.full_name || "Belum diisi"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>
                {account.email}{" "}
                <span className={`st-badge ${account.email_verified ? "ok" : "warn"}`}>
                  {account.email_verified ? "Terverifikasi" : "Belum terverifikasi"}
                </span>
              </dd>
            </div>
            <div>
              <dt>Peran</dt>
              <dd>{ROLE_LABELS[account.role]}</dd>
            </div>
          </dl>
          <div className="st-actions">
            <Link href="/edit-profile" className="st-button secondary">
              Edit profil
            </Link>
            {!account.email_verified ? (
              <button
                type="button"
                className="st-button"
                onClick={sendVerification}
                disabled={busy !== null}
              >
                {busy === "verify" ? "Mengirim…" : "Kirim ulang verifikasi"}
              </button>
            ) : null}
          </div>
          {verifyNotice ? (
            <p className={`st-notice ${verifyNotice.kind}`} role="status">
              {verifyNotice.text}
            </p>
          ) : null}
        </section>

        <section className="st-card">
          <h2>Keamanan</h2>
          <p className="st-text">
            Untuk mengganti kata sandi, kami kirim tautan atur ulang ke emailmu. Setelah diganti,
            semua sesi lain otomatis keluar.
          </p>
          <div className="st-actions">
            <button
              type="button"
              className="st-button"
              onClick={sendReset}
              disabled={busy !== null}
            >
              {busy === "reset" ? "Mengirim…" : "Kirim tautan ganti kata sandi"}
            </button>
          </div>
          {resetNotice ? (
            <p className={`st-notice ${resetNotice.kind}`} role="status">
              {resetNotice.text}
            </p>
          ) : null}
        </section>

        {isAdmin(account.role) ? (
          <section className="st-card">
            <h2>Administrasi</h2>
            <p className="st-text">Kelola lowongan, laporan, pengguna, dan audit log.</p>
            <div className="st-actions">
              <Link href="/admin" className="st-button secondary">
                Buka Panel Admin
              </Link>
            </div>
          </section>
        ) : null}

        <section className="st-card">
          <h2>Sesi</h2>
          <div className="st-actions">
            <Link href="/login" onClick={logout} className="st-button danger">
              Keluar dari Tempa
            </Link>
          </div>
        </section>
      </section>
    </main>
  );
}
