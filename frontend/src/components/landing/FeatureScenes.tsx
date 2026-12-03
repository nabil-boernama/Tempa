"use client";

// Adegan khusus halaman Fitur (berbeda dari Beranda). Pola gerak dari MotionSites: pindai
// dokumen + kartu bertumpuk ("Animated Cards"), cincin progres, dan percakapan yang diketik.
// Semua data di sini adalah ilustrasi.
import type { CSSProperties } from "react";
import { Typewriter } from "./HeroDemo";
import { CountUp } from "./motion";

const at = (delay: number) => ({ animationDelay: `${delay}s` }) as CSSProperties;

export function SceneDocScan() {
  const fields = [
    ["Pendidikan", "S1 Teknologi Informasi"],
    ["Pengalaman", "2 proyek, 1 magang"],
    ["Keterampilan", "6 ditemukan"],
    ["Bahasa", "Indonesia, Inggris"],
  ];
  return (
    <div className="fs-doc">
      <div className="fs-paper" aria-hidden="true">
        <span className="fs-paper-title" />
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className="fs-line" style={{ width: `${55 + ((i * 37) % 40)}%` }} />
        ))}
        <span className="fs-laser" />
      </div>
      <div className="fs-fields">
        <p className="hd-label">Hasil ekstraksi</p>
        {fields.map(([label, value], i) => (
          <div key={label} className="fs-field" style={at(0.9 + i * 0.35)}>
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
        <div className="fs-confirm" style={at(2.6)}>
          ✓ Siap dikonfirmasi
        </div>
      </div>
    </div>
  );
}

export function SceneJobStack() {
  const jobs = [
    { title: "Magang Data Analyst", company: "PT Data Nusantara", tag: "Disimpan" },
    { title: "Magang Frontend", company: "PT Teknologi Nusantara", tag: "Sudah melamar" },
    { title: "Magang UI/UX", company: "PT Kreatif Digital", tag: "Disimpan" },
  ];
  return (
    <div className="fs-stack">
      <div className="fs-source">
        <span className="fs-source-pill is-on">Katalog</span>
        <span className="fs-source-pill">Dari teks</span>
        <span className="fs-source-pill">Dari tautan</span>
      </div>
      <div className="fs-cards">
        {jobs.map((job, i) => (
          <article key={job.title} className="fs-job" style={at(0.2 + i * 0.45)}>
            <div>
              <strong>{job.title}</strong>
              <span>{job.company}</span>
            </div>
            <span className={`fs-tag${job.tag === "Sudah melamar" ? " is-applied" : ""}`}>
              {job.tag}
            </span>
          </article>
        ))}
      </div>
    </div>
  );
}

export function SceneRing() {
  const skills: Array<[string, boolean]> = [
    ["React", true],
    ["TypeScript", true],
    ["Git", true],
    ["Next.js", false],
    ["Testing", false],
  ];
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="fs-ring-scene">
      <div className="fs-ring">
        <svg viewBox="0 0 128 128" aria-hidden="true">
          <circle cx="64" cy="64" r={radius} className="fs-ring-track" />
          <circle
            cx="64"
            cy="64"
            r={radius}
            className="fs-ring-fill"
            style={
              {
                strokeDasharray: circumference,
                "--fs-ring-end": circumference * (1 - 0.78),
                "--fs-ring-start": circumference,
              } as CSSProperties
            }
          />
        </svg>
        <div className="fs-ring-label">
          <strong>
            <CountUp to={78} suffix="%" />
          </strong>
          <span>Cocok</span>
        </div>
      </div>
      <ul className="fs-skill-list">
        {skills.map(([skill, ok], i) => (
          <li key={skill} className={ok ? "is-ok" : "is-gap"} style={at(0.5 + i * 0.3)}>
            <span aria-hidden="true">{ok ? "✓" : "!"}</span>
            {skill}
            <em>{ok ? "Ada di CV" : "Perlu ditingkatkan"}</em>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SceneChat() {
  const scores: Array<[string, number]> = [
    ["Relevansi", 85],
    ["Struktur", 70],
    ["Kejelasan", 80],
  ];
  return (
    <div className="fs-chat">
      <div className="fs-bubble fs-bot" style={at(0.1)}>
        <span className="fs-avatar" aria-hidden="true">
          AI
        </span>
        <p>
          <Typewriter
            text="Apa alasan kamu tertarik dengan posisi Frontend ini?"
            delay={400}
            speed={26}
          />
        </p>
      </div>
      <div className="fs-typing" style={at(1.9)} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="fs-bubble fs-user" style={at(3)}>
        <p>Saya suka membangun antarmuka yang mudah dipakai dan sudah membuat dua proyek React.</p>
      </div>
      <div className="fs-report" style={at(4)}>
        <p className="hd-label">Report card</p>
        {scores.map(([label, value], i) => (
          <div key={label} className="fs-score-row">
            <span>{label}</span>
            <div className="fs-score-track">
              <span style={{ ...at(4.2 + i * 0.2), width: `${value}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
