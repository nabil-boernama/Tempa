import type { CSSProperties } from "react";
import Link from "next/link";
import { HeroDemo, RotatingType } from "./HeroDemo";
import { LandingShell } from "./LandingShell";
import { Faq, StickySteps } from "./HomeExtras";
import { LoopScene } from "./LoopScene";
import { SceneInterview } from "./HeroDemo";
import { AmbientVideo, ArrowLink, Reveal, ScrollWords, Tilt3D } from "./motion";

const z = (depth: number) => ({ "--z": depth }) as CSSProperties;

// Pecahan kaca melayang di sekitar kartu (konsep "Facet Glass" MotionSites, versi terang).
function GlassShards() {
  return (
    <>
      <span className="ld-shard ld-shard-a ld-layer" style={z(-90)} />
      <span className="ld-shard ld-shard-b ld-layer" style={z(-140)} />
      <span className="ld-shard ld-shard-c ld-layer" style={z(110)} />
      <span className="ld-orb ld-layer" style={z(-200)} />
      <div className="ld-chip ld-chip-top ld-layer" style={z(120)}>
        <span className="ld-chip-dot" aria-hidden="true" />
        <RotatingType phrases={["CV dianalisis AI", "Skill gap ditemukan", "Report card siap"]} />
      </div>
      <div className="ld-chip ld-chip-bottom ld-layer" style={z(90)}>
        <span aria-hidden="true">🎙️</span>
        Simulasi wawancara 8 soal
      </div>
    </>
  );
}

function HeroSection() {
  return (
    <section className="hero ld-hero">
      <div className="hero-content">
        <h1>
          <span className="hero-title-primary">Temukan potensi Anda.</span>
          <span className="hero-title-secondary">Bangun karier masa depan.</span>
        </h1>

        <p className="hero-description">
          TEMPA. membantu Anda siap memasuki dunia kerja lewat analisis keterampilan, rekomendasi
          pekerjaan sesuai profil, dan latihan wawancara berbasis AI.
        </p>

        <div className="hero-actions">
          <ArrowLink href="/register">Mulai</ArrowLink>
          <Link href="/fitur" className="secondary-button">
            Jelajahi Fitur
          </Link>
        </div>
      </div>

      <Tilt3D className="ld-hero-scene">
        <GlassShards />
        <div className="ld-layer" style={z(40)}>
          <HeroDemo />
        </div>
      </Tilt3D>
    </section>
  );
}

const VALUES = [
  {
    title: "Berangkat dari datamu sendiri",
    text: "Analisis memakai CV yang kamu unggah dan lowongan yang kamu pilih, bukan saran umum.",
  },
  {
    title: "Umpan balik yang bisa ditindaklanjuti",
    text: "Kamu melihat kemampuan yang belum ada di CV dan penilaian untuk setiap jawaban wawancara.",
  },
  {
    title: "Latihan dengan suaramu",
    text: "Pertanyaan dibacakan dan jawaban bisa diucapkan; teksnya muncul langsung saat kamu bicara.",
  },
];

function ValuesSection() {
  return (
    <section className="ld-values" aria-labelledby="ld-values-title">
      <Reveal blur className="ld-values-head">
        <span className="ld-eyebrow">Kenapa Tempa</span>
        <h2 id="ld-values-title">Persiapan yang terasa nyata, bukan tebakan</h2>
      </Reveal>
      <div className="ld-values-grid">
        {VALUES.map((value, index) => (
          <Reveal key={value.title} delay={index * 0.12}>
            <article className="ld-value">
              <span className="ld-value-index" aria-hidden="true">
                {index + 1}
              </span>
              <h3>{value.title}</h3>
              <p>{value.text}</p>
            </article>
          </Reveal>
        ))}
      </div>
      <Reveal className="ld-values-more">
        <ArrowLink href="/fitur" className="secondary-button ld-wide-button">
          Lihat semua fitur
        </ArrowLink>
      </Reveal>
    </section>
  );
}

const ROLES = [
  "Desainer UI/UX",
  "Pengembang Frontend",
  "Pengembang Backend",
  "Analis Data",
  "Product Manager",
  "Quality Assurance",
  "DevOps Engineer",
  "Digital Marketing",
];

// Pita berjalan tanpa henti (marquee), berhenti saat disentuh kursor.
function RoleMarquee() {
  const items = [...ROLES, ...ROLES];
  return (
    <section className="ld-marquee" aria-label="Contoh posisi yang bisa kamu latih">
      <p>Latih wawancara untuk posisi seperti</p>
      <div className="ld-marquee-track">
        <div className="ld-marquee-row">
          {items.map((role, index) => (
            <span key={index} className="ld-marquee-item" aria-hidden={index >= ROLES.length}>
              {role}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

// Pita video 3D dengan kartu demo di atasnya (komposisi "Quantum Lucid" dari MotionSites,
// video aslinya digeser ke biru Tempa).
function PracticeBand() {
  return (
    <section className="ld-band" aria-labelledby="ld-band-title">
      <div className="page-container ld-band-copy">
        <Reveal blur>
          <span className="ld-eyebrow">Simulasi Wawancara</span>
          <h2 id="ld-band-title">Latihan kapan saja, tanpa canggung</h2>
          <p>
            Pertanyaan dibacakan, kamu menjawab dengan suara, dan transkrip muncul saat kamu bicara.
            Setelah 8 soal, report card menunjukkan apa yang sudah baik dan apa yang perlu diasah.
          </p>
        </Reveal>
      </div>
      <div className="ld-band-media">
        <AmbientVideo src="/landing/blue-cloth.mp4" poster="/landing/blue-cloth.jpg" />
        <Reveal className="ld-band-card">
          <LoopScene duration={8500} scene={<SceneInterview />} />
        </Reveal>
      </div>
    </section>
  );
}

export default function LandingPage() {
  return (
    <LandingShell>
      <div className="page-container">
        <HeroSection />
      </div>

      <RoleMarquee />

      <section className="ld-statement" aria-label="Ringkasan Tempa">
        <ScrollWords text="Tempa menghubungkan CV, lowongan, dan latihan wawancara dalam satu alur, supaya kamu tahu persis apa yang perlu disiapkan sebelum melamar." />
      </section>

      <div className="page-container">
        <StickySteps />
      </div>

      <PracticeBand />

      <div className="page-container">
        <ValuesSection />
        <Faq />
      </div>
    </LandingShell>
  );
}
