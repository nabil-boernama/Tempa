import { LandingShell } from "./LandingShell";
import { ArrowLink, Reveal, ScrollWords } from "./motion";

const PILLARS = [
  {
    title: "Masalah yang kami lihat",
    text: "Banyak mahasiswa melamar tanpa tahu kemampuan apa yang masih kurang untuk posisi yang diincar, dan jarang berlatih wawancara sebelum hari H.",
  },
  {
    title: "Cara Tempa membantu",
    text: "Satu alur dari CV, ke kecocokan dengan lowongan, sampai gladi wawancara, dengan umpan balik yang berangkat dari data milikmu sendiri.",
  },
  {
    title: "Teknologi di baliknya",
    text: "Azure OpenAI untuk ekstraksi CV, analisis, dan penilaian; Azure Speech untuk membacakan pertanyaan dan mengubah suaramu jadi teks.",
  },
];

const TEAM = [
  { name: "Axel", role: "Ketua tim, frontend & backend" },
  { name: "Nabil", role: "Lowongan, wawancara & autentikasi" },
  { name: "Yuki", role: "Desain antarmuka (Figma)" },
];

export default function AboutPage() {
  return (
    <LandingShell>
      <div className="page-container">
        <section className="ld-page-head ld-about-head">
          <Reveal blur>
            <span className="ld-eyebrow">Tentang</span>
            <h1 className="ld-page-title">Tentang Tempa</h1>
            <p>
              Tempa adalah platform persiapan karier untuk mahasiswa: dari CV, ke analisis
              kesenjangan kemampuan terhadap lowongan, sampai gladi wawancara berbasis AI.
            </p>
          </Reveal>
        </section>
      </div>

      <section className="ld-statement" aria-label="Misi Tempa">
        <ScrollWords text="Kami ingin setiap mahasiswa masuk ke ruang wawancara dengan tahu kekuatannya, tahu kekurangannya, dan sudah pernah berlatih menjawab." />
      </section>

      <div className="page-container">
        <div className="ld-values-grid ld-pillars">
          {PILLARS.map((pillar, index) => (
            <Reveal key={pillar.title} delay={index * 0.12}>
              <article className="ld-value">
                <span className="ld-value-index" aria-hidden="true">
                  {index + 1}
                </span>
                <h3>{pillar.title}</h3>
                <p>{pillar.text}</p>
              </article>
            </Reveal>
          ))}
        </div>

        <section className="ld-team" aria-labelledby="ld-team-title">
          <Reveal blur>
            <span className="ld-eyebrow">Tim</span>
            <h2 id="ld-team-title">Kelompok 16 Senior Project TI UGM</h2>
            <p>Dibangun oleh mahasiswa Teknologi Informasi, Universitas Gadjah Mada.</p>
          </Reveal>
          <div className="ld-team-grid">
            {TEAM.map((member, index) => (
              <Reveal key={member.name} delay={index * 0.12}>
                <article className="ld-member">
                  <span className="ld-member-avatar" aria-hidden="true">
                    {member.name[0]}
                  </span>
                  <h3>{member.name}</h3>
                  <p>{member.role}</p>
                </article>
              </Reveal>
            ))}
          </div>
        </section>

        <Reveal className="ld-values-more">
          <ArrowLink href="/register">Mulai Sekarang</ArrowLink>
        </Reveal>
      </div>
    </LandingShell>
  );
}
