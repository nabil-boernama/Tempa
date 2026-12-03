"use client";

import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import "@/components/app-shell/page-transition.css";

// Halaman landing (milik Axel) punya animasi sendiri; jangan ikut ditransisikan.
const LANDING_PATHS = new Set(["/", "/fitur", "/tentang"]);

/**
 * Template root di-mount ulang setiap navigasi antar-segmen teratas
 * (mis. /dashboard -> /my-profile), sehingga <ViewTransition> memicu animasi
 * enter/exit bawaan React + View Transitions API (lihat guide Next 16 "view-transitions").
 * Sidebar diberi view-transition-name sendiri di CSS agar tetap diam.
 */
export default function Template({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (LANDING_PATHS.has(pathname)) return children;

  return (
    <ViewTransition enter="app-page-enter" exit="app-page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
