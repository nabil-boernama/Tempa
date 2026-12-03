"use client";

import { useEffect, useState } from "react";

const SECTIONS = [
  { id: "home", label: "Beranda" },
  { id: "features", label: "Fitur" },
  { id: "about", label: "Tentang" },
];

// Menu aktif mengikuti section yang sedang terlihat saat halaman di-scroll.
export function LandingNav() {
  const [active, setActive] = useState("home");

  useEffect(() => {
    function update() {
      const atBottom = window.innerHeight + window.scrollY >= document.body.scrollHeight - 4;
      if (atBottom) return setActive(SECTIONS[SECTIONS.length - 1].id);
      let current = SECTIONS[0].id;
      for (const { id } of SECTIONS) {
        const section = document.getElementById(id);
        if (section && section.getBoundingClientRect().top <= 140) current = id;
      }
      setActive(current);
    }
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <nav className="nav-links" aria-label="Navigasi utama">
      {SECTIONS.map(({ id, label }) => (
        <a
          key={id}
          href={`#${id}`}
          className={active === id ? "active" : undefined}
          aria-current={active === id ? "location" : undefined}
        >
          {label}
        </a>
      ))}
    </nav>
  );
}
