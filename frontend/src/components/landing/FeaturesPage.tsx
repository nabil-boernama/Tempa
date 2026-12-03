import type { ReactNode } from "react";
import { SceneChat, SceneDocScan, SceneJobStack, SceneRing } from "./FeatureScenes";
import { LandingShell } from "./LandingShell";
import { LoopScene } from "./LoopScene";
import { ArrowLink, Reveal, ScrollLine } from "./motion";

// Fitur yang benar-benar ada di aplikasi, urut sesuai alur pemakaian.
const STEPS = [
  {
    step: "01",
    title: "CV Saya",
    text: "Unggah CV PDF, AI mengekstrak keterampilan, pengalaman, dan pendidikan untuk kamu periksa.",
  },
  {
    step: "02",
    title: "Lowongan Kerja",
    text: "Jelajahi lowongan magang terkurasi atau simpan lowongan sendiri dari teks maupun tautan.",
  },
  {
    step: "03",
    title: "Analisa Kemampuan",
    text: "Bandingkan CV dengan lowongan untuk melihat skor kecocokan dan kemampuan yang perlu ditingkatkan.",
  },
  {
    step: "04",
    title: "Simulasi Wawancara",
    text: "Latihan 8 pertanyaan sesuai lowongan, jawab dengan teks atau suara, lalu dapatkan report card.",
  },
];

const DETAILS: Array<{
  eyebrow: string;
  title: string;
  points: string[];
  scene: ReactNode;
  duration: number;
}> = [
  {
    eyebrow: "CV Saya",
    title: "CV-mu dibaca AI, kamu yang memastikan",
    points: [
      "Unggah CV dalam format PDF.",
      "Keterampilan, pengalaman, dan pendidikan diekstrak otomatis.",
      "Periksa dan sunting hasilnya sebelum dikonfirmasi.",
    ],
    scene: <SceneDocScan />,
    duration: 6000,
  },
  {
    eyebrow: "Lowongan Kerja",
    title: "Kumpulkan lowongan incaranmu di satu tempat",
    points: [
      "Jelajahi katalog lowongan magang terkurasi.",
      "Tambahkan lowongan sendiri dari teks atau tautan.",
      "Tandai lowongan yang disimpan atau sudah dilamar.",
    ],
    scene: <SceneJobStack />,
    duration: 5000,
  },
  {
    eyebrow: "Analisa Kemampuan",
    title: "Tahu seberapa cocok sebelum melamar",
    points: [
      "Skor kecocokan dihitung dari CV dan deskripsi lowongan.",
      "Kemampuan yang belum ada di CV ditandai jelas.",
      "Hasil analisis terakhir tersimpan per lowongan di akunmu.",
    ],
    scene: <SceneRing />,
    duration: 5500,
  },
  {
    eyebrow: "Simulasi Wawancara",
    title: "Gladi wawancara dengan suaramu sendiri",
    points: [
      "8 pertanyaan disusun sesuai lowongan yang kamu pilih.",
      "Pertanyaan dibacakan; jawab dengan teks atau suara.",
      "Report card berisi penilaian tiap jawaban dan riwayat sesi.",
    ],
    scene: <SceneChat />,
    duration: 7500,
  },
];

export default function FeaturesPage() {
  return (
    <LandingShell>
      <div className="page-container">
        <section className="features-intro ld-page-head">
          <Reveal blur>
            <span className="ld-eyebrow">Fitur</span>
            <h1 className="ld-page-title">Semua yang Anda Butuhkan untuk Berkembang</h1>
            <h2 className="ld-page-subtitle">Masa Depan Karier Anda Dimulai di Sini</h2>
            <p>
              Jelajahi berbagai fitur yang dirancang untuk membantu Anda mempersiapkan diri memasuki
              dunia kerja.
            </p>
          </Reveal>

          <ScrollLine>
            <div className="ld-features">
              {STEPS.map((feature, index) => (
                <Reveal key={feature.title} delay={index * 0.12} className="ld-feature-wrap">
                  <article className="ld-feature">
                    <span className="ld-feature-number" aria-hidden="true">
                      {feature.step}
                    </span>
                    <h4>{feature.title}</h4>
                    <p>{feature.text}</p>
                  </article>
                </Reveal>
              ))}
            </div>
          </ScrollLine>
        </section>

        <div className="ld-details">
          {DETAILS.map((detail, index) => (
            <section key={detail.title} className={`ld-detail${index % 2 ? " is-reversed" : ""}`}>
              <Reveal blur className="ld-detail-text">
                <span className="ld-eyebrow">{detail.eyebrow}</span>
                <h2>{detail.title}</h2>
                <ul>
                  {detail.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              </Reveal>
              <Reveal delay={0.15} className="ld-detail-visual">
                <LoopScene duration={detail.duration} scene={detail.scene} />
              </Reveal>
            </section>
          ))}
        </div>

        <Reveal className="ld-values-more">
          <ArrowLink href="/register">Coba Sekarang</ArrowLink>
        </Reveal>
      </div>
    </LandingShell>
  );
}
