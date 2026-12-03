"use client";

import Link from "next/link";
import { isAdmin } from "@/lib/admin";
import type { Role } from "@/lib/auth";
import { logout } from "@/lib/session";
import { AppIcon, type AppIconName } from "./icons";
import { TempaLogo } from "./TempaLogo";
import "./app-shell.css";

// Menu utama sesuai Figma Yuki. Satu sumber untuk semua halaman yang memakai sidebar.
export const APP_NAVIGATION: { label: string; href: string; icon: AppIconName }[] = [
  { label: "Beranda", href: "/dashboard", icon: "dashboard" },
  { label: "Profil Saya", href: "/my-profile", icon: "profile" },
  { label: "CV Saya", href: "/my-cv", icon: "file" },
  { label: "Lowongan Kerja", href: "/job-vacancies", icon: "briefcase" },
  { label: "Lowongan Saya", href: "/my-jobs", icon: "saved" },
  { label: "Analisa Kemampuan", href: "/skill-analysis", icon: "chart" },
  { label: "Simulasi Wawancara", href: "/mock-interview", icon: "interview" },
  { label: "Riwayat Wawancara", href: "/interview-history", icon: "history" },
];

type Props = {
  /** href menu yang sedang aktif, mis. "/my-profile". */
  active: string;
  role?: Role;
};

export function AppSidebar({ active, role }: Props) {
  const link = (href: string, label: string, icon: AppIconName, onClick?: () => void) => (
    <Link
      href={href}
      key={href}
      className={href === active ? "active" : ""}
      aria-current={href === active ? "page" : undefined}
      onClick={onClick}
    >
      <AppIcon name={icon} />
      <span>{label}</span>
    </Link>
  );

  return (
    <aside className="dashboard-sidebar app-sidebar">
      <Link href="/" className="dashboard-brand" aria-label="Tempa, ke beranda">
        <TempaLogo />
      </Link>
      <nav className="dashboard-navigation" aria-label="Navigasi utama">
        {APP_NAVIGATION.map((item) => link(item.href, item.label, item.icon))}
      </nav>
      <div className="dashboard-sidebar-bottom">
        {role && isAdmin(role) ? link("/admin", "Panel Admin", "admin") : null}
        {link("/settings", "Pengaturan", "settings")}
        {link("/login", "Keluar", "logout", logout)}
      </div>
    </aside>
  );
}
