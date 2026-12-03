"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

// Membaca `token` dari fragment URL (#token=...). Mengembalikan null selama render server
// dan hidrasi (belum diketahui), lalu string token atau "" bila tidak ada.
export function useHashToken(): string | null {
  const hash = useSyncExternalStore<string | null>(
    subscribe,
    () => window.location.hash,
    () => null,
  );
  if (hash === null) return null;
  return new URLSearchParams(hash.replace(/^#/, "")).get("token") ?? "";
}
