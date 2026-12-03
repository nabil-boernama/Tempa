import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { LandingNav } from "./LandingNav";
import { AmbientVideo, ArrowLink, Reveal } from "./motion";
import "./landing-extra.css";
import "./landing-motion.css";
import "./hero-demo.css";

function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-container">
        <Link href="/" className="brand" aria-label="Tempa">
          <Image src="/brand/tempa-logo.png" alt="Tempa" width={113} height={23} priority />
        </Link>

        <LandingNav />

        <div className="nav-actions">
          <Link href="/login" className="login-link">
            Masuk
          </Link>
          <Link href="/register" className="nav-cta">
            Mulai
          </Link>
        </div>
      </div>
    </header>
  );
}

// Pola kartu video biru + watermark dari prompt MotionSites "Kresna Footer".
function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="ld-footer">
      <div className="ld-footer-inner">
        <Reveal blur>
          <div className="ld-cta">
            <AmbientVideo src="/landing/blue-light.mp4" poster="/landing/blue-light.jpg" />
            <div className="ld-cta-content">
              <h2>
                Siap melangkah
                <br />
                ke wawancara berikutnya?
              </h2>
              <p>Buat akun gratis, unggah CV, dan mulai latihan hari ini.</p>
              <div className="ld-cta-actions">
                <ArrowLink href="/register" className="ld-cta-primary">
                  Daftar Sekarang
                </ArrowLink>
                <Link href="/login" className="ld-cta-secondary">
                  Saya sudah punya akun
                </Link>
              </div>
            </div>
          </div>
        </Reveal>

        <div className="ld-footer-grid">
          <div className="ld-footer-brand">
            <Image src="/brand/tempa-logo.png" alt="Tempa" width={113} height={23} />
            <p>Platform Pengembangan Karir untuk mahasiswa.</p>
          </div>
          <nav aria-label="Navigasi" className="ld-footer-col">
            <h3>Navigasi</h3>
            <Link href="/">Beranda</Link>
            <Link href="/fitur">Fitur</Link>
            <Link href="/tentang">Tentang</Link>
          </nav>
          <nav aria-label="Aplikasi" className="ld-footer-col">
            <h3>Aplikasi</h3>
            <Link href="/my-cv">CV Saya</Link>
            <Link href="/job-vacancies">Lowongan Kerja</Link>
            <Link href="/skill-analysis">Analisa Kemampuan</Link>
            <Link href="/mock-interview">Simulasi Wawancara</Link>
          </nav>
          <nav aria-label="Akun" className="ld-footer-col">
            <h3>Akun</h3>
            <Link href="/login">Masuk</Link>
            <Link href="/register">Daftar</Link>
            <Link href="/forgot-password">Lupa Kata Sandi</Link>
          </nav>
        </div>

        <div className="ld-footer-bottom">
          <span>© {year} Tempa · Kelompok 16 Senior Project TI UGM</span>
        </div>
      </div>

      <div className="ld-watermark" aria-hidden="true">
        TEMPA
      </div>
    </footer>
  );
}

export function LandingShell({ children }: { children: ReactNode }) {
  return (
    <main className="ld-page">
      <Navbar />
      {children}
      <Footer />
    </main>
  );
}
