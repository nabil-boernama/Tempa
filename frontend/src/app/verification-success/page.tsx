import Link from "next/link";

export default function VerificationSuccessPage() {
  return (
    <main className="verification-success-page">
      <section className="verification-success-welcome">
        <Link href="/" className="verification-success-brand">
          TEMPA.
        </Link>
      </section>

      <section className="verification-success-form-section">
        <div className="verification-success-content">
          <header className="verification-success-heading">
            <div
              className="verification-success-icon"
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <circle
                  cx="24"
                  cy="24"
                  r="15"
                  stroke="currentColor"
                  strokeWidth="3"
                />
                <path
                  d="M17.5 24.5L22 29L30.5 19.5"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <div className="verification-success-copy">
              <h1>Email Verified Successfully!</h1>
              <p>
                Your TEMPA. account is now ready to use.
              </p>
            </div>
          </header>

          <Link
            href="/login"
            className="verification-success-button"
          >
            Continue to Sign In
          </Link>
        </div>
      </section>
    </main>
  );
}