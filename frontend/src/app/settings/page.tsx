"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ApiError } from "@/lib/api";
import { ROLE_LABELS, isAdmin } from "@/lib/admin";
import { requestPasswordReset, requestVerificationEmail } from "@/lib/auth";
import { logout, useSession } from "@/lib/session";
import "./settings.css";

type IconName =
  | "dashboard"
  | "profile"
  | "file"
  | "briefcase"
  | "saved"
  | "chart"
  | "interview"
  | "history"
  | "settings"
  | "logout";

function Icon({ name }: { name: IconName }) {
  const icons: Record<IconName, ReactNode> = {
    dashboard: (
      <>
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
      </>
    ),
    profile: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c.6-4 3.4-6 8-6s7.4 2 8 6" />
      </>
    ),
    file: (
      <>
        <path d="M6 3h8l5 5v13H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
        <path d="M14 3v6h5M8 13h8M8 17h6" />
      </>
    ),
    briefcase: (
      <>
        <rect x="3" y="7" width="18" height="14" rx="2" />
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18" />
      </>
    ),
    saved: (
      <>
        <path d="M6 3h12a2 2 0 0 1 2 2v16l-8-5-8 5V5a2 2 0 0 1 2-2Z" />
        <path d="m9 10 2 2 4-4" />
      </>
    ),
    chart: (
      <>
        <path d="M3 3v18h18" />
        <path d="m7 14 4-4 3 3 6-7M16 6h4v4" />
      </>
    ),
    interview: (
      <>
        <path d="M4 5h13a3 3 0 0 1 3 3v7a3 3 0 0 1-3 3H9l-5 3V5Z" />
        <path d="M8 10h8M8 14h5" />
      </>
    ),
    history: (
      <>
        <path d="M3 12a9 9 0 1 0 2.6-6.4L3 8" />
        <path d="M3 3v5h5M12 7v5l3 2" />
      </>
    ),
    settings: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M19 13.5a7 7 0 0 0 0-3l2-1.5-2-3.5-2.3 1a8 8 0 0 0-2.5-1.4L14 2h-4l-.4 3.1A8 8 0 0 0 7 6.5l-2.3-1-2 3.5 2 1.5a7 7 0 0 0 0 3l-2 1.5 2 3.5 2.3-1a8 8 0 0 0 2.5 1.4L10 22h4l.4-3.1a8 8 0 0 0 2.5-1.4l2.3 1 2-3.5Z" />
      </>
    ),
    logout: (
      <>
        <path d="M10 17l5-5-5-5M15 12H3" />
        <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
      </>
    ),
  };

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {icons[name]}
    </svg>
  );
}

const navigation = [
  { label: "Dashboard", href: "/dashboard", icon: "dashboard" as const },
  { label: "My Profile", href: "/my-profile", icon: "profile" as const },
  { label: "My CV", href: "/my-cv", icon: "file" as const },
  { label: "Job Vacancies", href: "/job-vacancies", icon: "briefcase" as const },
  { label: "My Jobs", href: "/my-jobs", icon: "saved" as const },
  { label: "Skill Analysis", href: "/skill-analysis", icon: "chart" as const },
  { label: "Mock Interview", href: "/mock-interview", icon: "interview" as const },
  { label: "Interview History", href: "/interview-history", icon: "history" as const },
];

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
      setVerifyNotice({ kind: "success", text: "Tautan verifikasi dikirim. Periksa kotak masuk atau folder spam." });
    } catch (error) {
      setVerifyNotice({ kind: "error", text: error instanceof ApiError ? error.message : "Email verifikasi gagal dikirim." });
    } finally {
      setBusy(null);
    }
  }

  async function sendReset() {
    setBusy("reset");
    setResetNotice(null);
    try {
      await requestPasswordReset(account.email);
      setResetNotice({ kind: "success", text: `Tautan ganti kata sandi dikirim ke ${account.email}.` });
    } catch (error) {
      setResetNotice({ kind: "error", text: error instanceof ApiError ? error.message : "Tautan gagal dikirim." });
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="dashboard-page">
      <aside className="dashboard-sidebar">
        <Link href="/" className="dashboard-brand">
          <strong>TEMPA.</strong>
          <span>Career Preparation Platform</span>
        </Link>

        <nav className="dashboard-navigation" aria-label="Main navigation">
          {navigation.map((item) => (
            <Link href={item.href} key={item.label}>
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="dashboard-sidebar-bottom">
          <Link href="/settings" className="active" aria-current="page">
            <Icon name="settings" />
            <span>Settings</span>
          </Link>

          <Link href="/login" onClick={logout}>
            <Icon name="logout" />
            <span>Logout</span>
          </Link>
        </div>
      </aside>

      <section className="dashboard-main st-main">
        <header className="st-heading">
          <h1>Settings</h1>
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
              <dt>Role</dt>
              <dd>{ROLE_LABELS[account.role]}</dd>
            </div>
          </dl>
          <div className="st-actions">
            <Link href="/edit-profile" className="st-button secondary">
              Edit profil
            </Link>
            {!account.email_verified ? (
              <button type="button" className="st-button" onClick={sendVerification} disabled={busy !== null}>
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
            <button type="button" className="st-button" onClick={sendReset} disabled={busy !== null}>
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
