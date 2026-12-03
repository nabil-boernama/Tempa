"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export const LANDING_PAGES = [
  { href: "/", label: "Beranda" },
  { href: "/fitur", label: "Fitur" },
  { href: "/tentang", label: "Tentang" },
];

// Setiap menu adalah halaman sendiri; menu aktif mengikuti URL.
export function LandingNav() {
  const pathname = usePathname();
  return (
    <nav className="nav-links" aria-label="Navigasi utama">
      {LANDING_PAGES.map(({ href, label }) => {
        const active = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            className={active ? "active" : undefined}
            aria-current={active ? "page" : undefined}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
