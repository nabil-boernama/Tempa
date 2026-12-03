function Navbar() {
  return (
    <header className="navbar">
      <div className="navbar-container">
        <a href="#" className="brand">
          TEMPA.
        </a>

        <nav className="nav-links" aria-label="Main navigation">
          <a href="#home" className="active">
            Home
          </a>
          <a href="#features">Features</a>
          <a href="#about">About</a>
        </nav>

        <div className="nav-actions">
          <a href="/login" className="login-link">
            Login
          </a>
          <a href="/register" className="nav-cta">
            Get Started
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
        <h2>Your Career Overview</h2>
        <p>Track your career readiness.</p>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <p className="stat-label">Profile Completion</p>

          <strong className="stat-value primary">85%</strong>

          <div className="progress-track">
            <div
              className="progress-fill primary-fill"
              style={{ width: "85%" }}
            />
          </div>

          <p className="stat-caption">Profile Strength</p>
        </div>

        <div className="stat-card">
          <p className="stat-label">Skill Match</p>

          <strong className="stat-value success">92%</strong>

          <div className="progress-track">
            <div
              className="progress-fill success-fill"
              style={{ width: "92%" }}
            />
          </div>

          <p className="stat-caption">Job Compatibility</p>
        </div>
      </div>

      <div className="recommendations">
        <p className="recommendation-heading">Recommended Jobs</p>

        <div className="job-item">
          <div className="job-information">
            <strong>UI/UX Designer</strong>
            <span>PT Kreatif Digital</span>
            <span>Yogyakarta | Internship</span>
          </div>

          <span className="match-badge">85% Match</span>
        </div>

        <div className="job-item">
          <div className="job-information">
            <strong>Frontend Developer</strong>
            <span>PT Teknologi Nusantara</span>
            <span>Remote | Internship</span>
          </div>

          <span className="match-badge">78% Match</span>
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
            Discover your potential.
          </span>

          <span className="hero-title-secondary">
            Build your future career.
          </span>
        </h1>

        <p className="hero-description">
          TEMPA. helps you prepare the professional world through skill
          analysis, personalized job recommendations, and AI-powered
          interview practice.
        </p>

        <div className="hero-actions">
          <a href="/register" className="primary-button">
            Get Started <span aria-hidden="true">→</span>
          </a>

          <a href="#features" className="secondary-button">
            Explore Features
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
      <h2>Everything You Need to Grow</h2>

      <h3>Your Career Starts Here</h3>

      <p>
        Explore the tools designed to help you become career-ready.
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