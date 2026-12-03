"use client";

// Kartu demo hero yang berganti adegan: Ringkasan (frame 1 Figma Yuki), Analisa CV, dan
// Wawancara. Pola gerak dari MotionSites: equalizer suara "Vocari Hero" (ritme bicara: frasa
// 1,6–2,8 dtk, ±6 suku kata/dtk, riak dari tengah, cincin mic ikut menyala) dan tab dengan
// garis aksen dari "Quantum Lucid". Semua data di kartu ini adalah ilustrasi.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { CountUp, GrowBar } from "./motion";

function reducedMotion() {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Teks yang diketik huruf per huruf, dengan kursor berkedip. */
export function Typewriter({
  text,
  speed = 30,
  delay = 0,
  className = "",
}: {
  text: string;
  speed?: number;
  delay?: number;
  className?: string;
}) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (reducedMotion()) {
      const id = requestAnimationFrame(() => setCount(text.length));
      return () => cancelAnimationFrame(id);
    }
    let typed = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      timer = setInterval(() => {
        typed += 1;
        setCount(typed);
        if (typed >= text.length && timer) clearInterval(timer);
      }, speed);
    }, delay);
    return () => {
      clearTimeout(start);
      if (timer) clearInterval(timer);
    };
  }, [text, speed, delay]);
  const done = count >= text.length;
  return (
    <span className={className} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, count)}</span>
      <span className={`hd-caret${done ? " is-done" : ""}`} aria-hidden="true" />
    </span>
  );
}

/** Teks yang berganti-ganti dengan efek mengetik. */
export function RotatingType({
  phrases,
  interval = 3200,
}: {
  phrases: string[];
  interval?: number;
}) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return;
    const timer = setInterval(() => setIndex((value) => (value + 1) % phrases.length), interval);
    return () => clearInterval(timer);
  }, [phrases.length, interval]);
  return <Typewriter key={index} text={phrases[index]} speed={38} />;
}

/** Equalizer yang "berbicara" seperti suara sungguhan (pola Vocari Hero). */
export function VoiceBars({ bars = 26, delay = 0 }: { bars?: number; delay?: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = wrap.current;
    if (!node || reducedMotion()) return;
    const items = Array.from(node.querySelectorAll<HTMLSpanElement>(".hd-bar"));
    let frame = 0;
    const begin = performance.now() + delay;
    // Jadwal frasa: bicara 1,6–2,8 dtk, jeda 0,2–0,5 dtk.
    const phrases: Array<[number, number]> = [];
    let cursor = 0;
    while (cursor < 120) {
      const length = 1.6 + Math.random() * 1.2;
      phrases.push([cursor, cursor + length]);
      cursor += length + 0.2 + Math.random() * 0.3;
    }
    const envelope = (t: number) => {
      for (const [from, to] of phrases) {
        if (t >= from && t <= to) {
          const edge = Math.min(t - from, to - t);
          return Math.min(1, edge / 0.15);
        }
        if (from > t) break;
      }
      return 0;
    };
    const center = (items.length - 1) / 2;
    const tick = (now: number) => {
      const t = (now - begin) / 1000;
      let level = 0;
      items.forEach((bar, i) => {
        const distance = Math.abs(i - center) / center;
        const local = t - distance * 0.12; // riak dari tengah
        const syllable = Math.abs(Math.sin(local * Math.PI * 6 + Math.sin(local * 1.7) * 2));
        const band = 0.45 + 0.55 * Math.abs(Math.sin(local * 2.3 + i * 0.9));
        const voice = t > 0 ? envelope(local) * syllable * band : 0;
        level = Math.max(level, voice * (1 - distance * 0.5));
        bar.style.transform = `scaleY(${(0.12 + voice * (1 - distance * 0.55)).toFixed(3)})`;
      });
      node.style.setProperty("--voice", level.toFixed(3));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [delay]);
  return (
    <div ref={wrap} className="hd-voice" aria-hidden="true">
      <span className="hd-mic">🎙️</span>
      <div className="hd-bars">
        {Array.from({ length: bars }, (_, i) => (
          <span key={i} className="hd-bar" />
        ))}
      </div>
    </div>
  );
}

const pop = (delay: number) => ({ animationDelay: `${delay}s` }) as CSSProperties;

export function SceneSummary() {
  return (
    <div className="hd-scene">
      <div className="career-heading">
        <h2>Ringkasan Karir Anda</h2>
        <p>Pantau kesiapan karir anda.</p>
      </div>
      <div className="stats-grid">
        <div className="stat-card">
          <p className="stat-label">Kelengkapan Profil</p>
          <strong className="stat-value primary">
            <CountUp to={85} suffix="%" />
          </strong>
          <GrowBar to={85} className="primary-fill" />
          <p className="stat-caption">Kekuatan Profil</p>
        </div>
        <div className="stat-card">
          <p className="stat-label">Kecocokan Ketrampilan</p>
          <strong className="stat-value success">
            <CountUp to={92} suffix="%" />
          </strong>
          <GrowBar to={92} className="success-fill" />
          <p className="stat-caption">Kesesuaian Pekerjaan</p>
        </div>
      </div>
      <div className="recommendations">
        <p className="recommendation-heading">Rekomendasi Lowongan</p>
        <div className="job-item hd-pop" style={pop(0.5)}>
          <div className="job-information">
            <strong>Desainer UI/UX</strong>
            <span>PT Kreatif Digital</span>
            <span>Yogyakarta | Magang</span>
          </div>
          <span className="match-badge">85% Cocok</span>
        </div>
        <div className="job-item hd-pop" style={pop(0.7)}>
          <div className="job-information">
            <strong>Pengembang Frontend</strong>
            <span>PT Teknologi Nusantara</span>
            <span>Remote | Magang</span>
          </div>
          <span className="match-badge">78% Cocok</span>
        </div>
      </div>
    </div>
  );
}

const SKILLS = ["React", "TypeScript", "Figma", "Python", "SQL", "Kerja Tim"];

export function SceneCv() {
  return (
    <div className="hd-scene">
      <div className="career-heading">
        <h2>Analisa CV</h2>
        <p>
          <Typewriter text="AI membaca CV dan mengekstrak keterampilan…" delay={200} speed={26} />
        </p>
      </div>
      <div className="hd-file">
        <span className="hd-file-icon">PDF</span>
        <div>
          <strong>CV_Kamu.pdf</strong>
          <span>2 halaman</span>
        </div>
        <span className="hd-scan" aria-hidden="true" />
      </div>
      <p className="hd-label">Keterampilan ditemukan</p>
      <div className="hd-chips">
        {SKILLS.map((skill, i) => (
          <span key={skill} className="hd-chip hd-pop" style={pop(1.5 + i * 0.16)}>
            {skill}
          </span>
        ))}
      </div>
      <div className="hd-match hd-pop" style={pop(2.7)}>
        <div className="hd-match-row">
          <span>Kecocokan dengan Magang Frontend</span>
          <strong>
            <CountUp to={78} suffix="%" />
          </strong>
        </div>
        <GrowBar to={78} className="primary-fill" />
        <p>
          Perlu ditingkatkan: <b>Next.js</b>, <b>Testing</b>
        </p>
      </div>
    </div>
  );
}

export function SceneInterview() {
  return (
    <div className="hd-scene">
      <div className="hd-interview-head">
        <span className="hd-step">Pertanyaan 3 dari 8</span>
        <span className="hd-live">
          <i aria-hidden="true" /> Merekam
        </span>
      </div>
      <p className="hd-question">
        <Typewriter
          text="Ceritakan pengalamanmu menyelesaikan konflik dalam tim."
          delay={300}
          speed={28}
        />
      </p>
      <div className="hd-pop" style={pop(1.8)}>
        <VoiceBars delay={1900} />
      </div>
      <div className="hd-answer hd-pop" style={pop(2.1)}>
        <span className="hd-label">Transkrip langsung</span>
        <Typewriter
          text="Di proyek kampus, dua anggota berbeda pendapat soal desain. Saya ajak diskusi, kami uji dua versi, lalu pilih yang hasilnya lebih baik."
          delay={2300}
          speed={24}
        />
      </div>
      <div className="hd-score hd-pop" style={pop(6)}>
        <span>Penilaian jawaban</span>
        <strong>8/10</strong>
      </div>
    </div>
  );
}

const SCENES = [
  { id: "summary", label: "Ringkasan", duration: 6000, Scene: SceneSummary },
  { id: "cv", label: "Analisa CV", duration: 6500, Scene: SceneCv },
  { id: "interview", label: "Wawancara", duration: 8000, Scene: SceneInterview },
];

/** Kartu hero: tab adegan berganti otomatis dengan garis progres. */
export function HeroDemo() {
  const [index, setIndex] = useState(0);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (reducedMotion()) return;
    const timer = setTimeout(() => {
      setIndex((value) => (value + 1) % SCENES.length);
      setRound((value) => value + 1);
    }, SCENES[index].duration);
    return () => clearTimeout(timer);
  }, [index, round]);

  const current = SCENES[index];
  const Scene = current.Scene;
  return (
    <div className="career-card hd-card">
      <div className="hd-tabs" role="tablist" aria-label="Contoh tampilan Tempa">
        {SCENES.map((scene, i) => (
          <button
            key={scene.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            className={`hd-tab${i === index ? " is-active" : ""}`}
            onClick={() => {
              setIndex(i);
              setRound((value) => value + 1);
            }}
          >
            {scene.label}
            {i === index && (
              <span
                key={round}
                className="hd-tab-progress"
                style={{ animationDuration: `${scene.duration}ms` }}
              />
            )}
          </button>
        ))}
      </div>
      <div key={`${current.id}-${round}`} className="hd-stage" role="tabpanel">
        <Scene />
      </div>
    </div>
  );
}
