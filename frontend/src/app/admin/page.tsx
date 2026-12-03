"use client";

import Link from "next/link";
import { useState } from "react";
import { ROLE_LABELS, isAdmin } from "@/lib/admin";
import { logout, useSession } from "@/lib/session";
import { AuditPanel } from "./AuditPanel";
import { JobsPanel } from "./JobsPanel";
import { ReportsPanel } from "./ReportsPanel";
import { UsersPanel } from "./UsersPanel";

type Tab = "jobs" | "reports" | "users" | "audit";

const TABS: { value: Tab; label: string; superOnly: boolean }[] = [
  { value: "jobs", label: "Lowongan", superOnly: false },
  { value: "reports", label: "Laporan", superOnly: false },
  { value: "users", label: "Pengguna & role", superOnly: true },
  { value: "audit", label: "Audit log", superOnly: true },
];

export default function AdminPage() {
  const session = useSession();
  const [tab, setTab] = useState<Tab>("jobs");

  if (!session) return null;
  const { account, token } = session;

  if (!isAdmin(account.role)) {
    return (
      <main className="admin-denied">
        <h1>Halaman ini khusus admin</h1>
        <p>Akun {account.email} tidak punya akses ke panel admin.</p>
        <Link href="/dashboard" className="admin-primary-button">
          Kembali ke Dashboard
        </Link>
      </main>
    );
  }

  // Admin biasa mengurus lowongan dan laporan; pengguna, role, dan audit log khusus super admin.
  const tabs = TABS.filter((item) => !item.superOnly || account.role === "super_admin");

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div>
          <p className="admin-eyebrow">Tempa Admin</p>
          <h1>Panel admin</h1>
        </div>
        <div className="admin-header-actions">
          <span className="admin-account">{account.email}</span>
          <span className={`admin-role-badge ${account.role}`}>{ROLE_LABELS[account.role]}</span>
          <Link href="/dashboard" className="admin-link">
            Dashboard
          </Link>
          <Link href="/login" className="admin-link" onClick={logout}>
            Logout
          </Link>
        </div>
        {tabs.length > 1 ? (
          <nav className="admin-tabs" aria-label="Bagian panel admin">
            {tabs.map((item) => (
              <button
                key={item.value}
                type="button"
                aria-current={tab === item.value ? "page" : undefined}
                onClick={() => setTab(item.value)}
              >
                {item.label}
              </button>
            ))}
          </nav>
        ) : null}
      </header>

      <main className="admin-main">
        {tab === "jobs" ? <JobsPanel token={token} /> : null}
        {tab === "reports" ? <ReportsPanel token={token} /> : null}
        {tab === "users" ? <UsersPanel token={token} selfId={account.id} /> : null}
        {tab === "audit" ? <AuditPanel token={token} /> : null}
      </main>
    </div>
  );
}
