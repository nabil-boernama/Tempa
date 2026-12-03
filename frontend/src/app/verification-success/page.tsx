import Link from "next/link";
import "@/components/auth-email/auth-email.css";
import { VerificationResult } from "./verification-result";

// Token dibaca dari prop searchParams di Server Component, lalu diteruskan ke Client Component.
export default async function VerificationSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { token } = await searchParams;

  return (
    <main className="verification-success-page">
      <section className="verification-success-welcome">
        <Link href="/" className="verification-success-brand">
          TEMPA.
        </Link>
      </section>

      <section className="verification-success-form-section">
        <div className="verification-success-content">
          <VerificationResult token={typeof token === "string" ? token : ""} />
        </div>
      </section>
    </main>
  );
}
