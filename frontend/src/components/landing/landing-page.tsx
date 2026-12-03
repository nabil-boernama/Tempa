import Image from "next/image";

function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-container">
        <a href="#" className="brand" aria-label="Tempa">
          <Image src="/brand/tempa-logo.png" alt="Tempa" width={113} height={23} priority />
        </a>

        <nav className="nav-links" aria-label="Navigasi utama">
          <a href="#home" className="active">
            Beranda
          </a>
          <a href="#features">Fitur</a>
          <a href="#about">Tentang</a>
        </nav>

        <div className="nav-actions">
          <a href="/login" className="login-link">
            Masuk
          </a>
          <a href="/register" className="nav-cta">
            Mulai
          </a>
        </div>
      </div>
    </header>
  );
}

function CareerOverview() {
  return (
    <div className="career-card">
      <div className="career-heading">
        <h2>Ringkasan Karir Anda</h2>
        <p>Pantau kesiapan karir anda.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <p className="stat-label">Kelengkapan Profil</p>

          <strong className="stat-value primary">85%</strong>

          <div className="progress-track">
            <div
              className="progress-fill primary-fill"
              style={{ width: "85%" }}
            />
          </div>

          <p className="stat-caption">Kekuatan Profil</p>
        </div>

        <div className="stat-card">
          <p className="stat-label">Kecocokan Ketrampilan</p>

          <strong className="stat-value success">92%</strong>

          <div className="progress-track">
            <div
              className="progress-fill success-fill"
              style={{ width: "92%" }}
            />
          </div>

          <p className="stat-caption">Kesesuaian Pekerjaan</p>
        </div>
      </div>

      <div className="recommendations">
        <p className="recommendation-heading">Rekomendasi Lowongan</p>

        <div className="job-item">
          <div className="job-information">
            <strong>Desainer UI/UX</strong>
            <span>PT Kreatif Digital</span>
            <span>Yogyakarta | Magang</span>
          </div>

          <span className="match-badge">85% Cocok</span>
        </div>

        <div className="job-item">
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

function HeroSection() {
  return (
    <section className="hero" id="home">
      <div className="hero-content">
        <h1>
          <span className="hero-title-primary">
            Temukan potensi Anda.
          </span>

          <span className="hero-title-secondary">
            Bangun karier masa depan.
          </span>
        </h1>

        <p className="hero-description">
          TEMPA. membantu Anda siap memasuki dunia kerja lewat analisis
          keterampilan, rekomendasi pekerjaan sesuai profil, dan latihan
          wawancara berbasis AI.
        </p>

        <div className="hero-actions">
          <a href="/register" className="primary-button">
            Mulai <span aria-hidden="true">→</span>
          </a>

          <a href="#features" className="secondary-button">
            Jelajahi Fitur
          </a>
        </div>
      </div>

      <CareerOverview />
    </section>
  );
}

function FeaturesIntro() {
  return (
    <section className="features-intro" id="features">
      <h2>Semua yang Anda Butuhkan untuk Berkembang</h2>

      <h3>Masa Depan Karier Anda Dimulai di Sini</h3>

      <p>
        Jelajahi berbagai fitur yang dirancang untuk membantu Anda
        mempersiapkan diri memasuki dunia kerja.
      </p>
    </section>
  );
}

export default function LandingPage() {
  return (
    <main>
      <Navbar />

      <div className="page-container">
        <HeroSection />

        <FeaturesIntro />
      </div>
    </main>
  );
}