"use client";

import { useEffect, useRef, useState } from "react";
import { SceneCv, SceneInterview, SceneSummary } from "./HeroDemo";

const STEPS = [
  {
    title: "Unggah CV-mu",
    text: "AI membaca CV PDF dan mengekstrak keterampilan, pengalaman, dan pendidikan. Kamu periksa dan konfirmasi hasilnya.",
    Scene: SceneCv,
  },
  {
    title: "Pilih lowongan, lihat kecocokan",
    text: "Bandingkan CV dengan lowongan incaranmu: skor kecocokan dan kemampuan yang belum ada di CV langsung terlihat.",
    Scene: SceneSummary,
  },
  {
    title: "Gladi wawancara",
    text: "Jawab 8 pertanyaan sesuai lowongan dengan teks atau suara, lalu baca report card untuk setiap jawabanmu.",
    Scene: SceneInterview,
  },
];

/** Cara kerja: teks di kiri di-scroll, kartu di kanan menempel dan berganti adegan. */
export function StickySteps() {
  const [active, setActive] = useState(0);
  const refs = useRef<Array<HTMLDivElement | null>>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step));
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    refs.current.forEach((node) => node && observer.observe(node));
    return () => observer.disconnect();
  }, []);

  const Scene = STEPS[active].Scene;
  return (
    <section className="ld-how" aria-labelledby="ld-how-title">
      <div className="ld-how-head">
        <span className="ld-eyebrow">Cara Kerja</span>
        <h2 id="ld-how-title">Tiga langkah dari CV ke ruang wawancara</h2>
      </div>
      <div className="ld-how-grid">
        <div className="ld-how-steps">
          {STEPS.map((step, index) => (
            <div
              key={step.title}
              ref={(node) => {
                refs.current[index] = node;
              }}
              data-step={index}
              className={`ld-how-step${index === active ? " is-active" : ""}`}
            >
              <span className="ld-how-number">0{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          ))}
        </div>
        <div className="ld-how-visual">
          <div className="ld-how-sticky">
            <div className="ld-how-dots" aria-hidden="true">
              {STEPS.map((step, index) => (
                <span key={step.title} className={index === active ? "is-active" : ""} />
              ))}
            </div>
            <div className="career-card hd-card hd-card-solo">
              <div key={active} className="hd-stage">
                <Scene />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const FAQ = [
  {
    q: "Apakah Tempa gratis?",
    a: "Ya. Kamu cukup membuat akun dengan email atau Google untuk mulai memakai semua fitur.",
  },
  {
    q: "Format CV apa yang didukung?",
    a: "CV diunggah dalam format PDF. Setelah AI mengekstrak isinya, kamu bisa memeriksa dan menyunting hasilnya sebelum dikonfirmasi.",
  },
  {
    q: "Bagaimana skor kecocokan dihitung?",
    a: "Tempa membandingkan isi CV-mu dengan deskripsi lowongan memakai AI, lalu menampilkan skor dan kemampuan yang belum terlihat di CV.",
  },
  {
    q: "Apakah saya harus menjawab wawancara dengan suara?",
    a: "Tidak wajib. Kamu bisa menjawab dengan mengetik atau berbicara; jawaban suara diubah menjadi teks yang bisa kamu periksa sebelum dinilai.",
  },
  {
    q: "Lowongan apa saja yang tersedia?",
    a: "Ada katalog lowongan magang terkurasi, dan kamu juga bisa menyimpan lowongan sendiri dari teks atau tautan.",
  },
];

/** FAQ dengan animasi buka-tutup halus (grid-template-rows). */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="ld-faq" aria-labelledby="ld-faq-title">
      <div className="ld-faq-head">
        <span className="ld-eyebrow">FAQ</span>
        <h2 id="ld-faq-title">Pertanyaan yang sering diajukan</h2>
      </div>
      <div className="ld-faq-list">
        {FAQ.map((item, index) => {
          const isOpen = open === index;
          return (
            <div key={item.q} className={`ld-faq-item${isOpen ? " is-open" : ""}`}>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`faq-${index}`}
                onClick={() => setOpen(isOpen ? null : index)}
              >
                {item.q}
                <span className="ld-faq-icon" aria-hidden="true" />
              </button>
              <div id={`faq-${index}`} className="ld-faq-answer" role="region">
                <div>
                  <p>{item.a}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
