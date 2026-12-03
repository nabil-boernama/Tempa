import type { ReactNode } from "react";
import Link from "next/link";
import { TempaLogo } from "@/components/app-shell/TempaLogo";
import "./auth.css";

type Props = {
  /** Judul besar di panel biru (Figma 2–3); layar lain hanya menampilkan logo. */
  welcomeTitle?: string;
  welcomeLines?: string[];
  children: ReactNode;
};

// Kerangka halaman akun mengikuti Figma 2–7: panel biru 600px berisi logo putih di kiri,
// konten 420px di kanan. Di layar sempit panel biru menjadi header ringkas.
export function AuthLayout({ welcomeTitle, welcomeLines = [], children }: Props) {
  return (
    <main className="auth-page">
      <section className="auth-panel">
        <Link href="/" className="auth-logo" aria-label="Tempa, ke beranda">
          <TempaLogo height={32} tagline={false} />
        </Link>

        {welcomeTitle && (
          <div className="auth-welcome">
            <h1>{welcomeTitle}</h1>
            {welcomeLines.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
      </section>

      <section className="auth-main">
        <div className="auth-content">{children}</div>
      </section>
    </main>
  );
}

type HeadingProps = {
  title: string;
  description?: ReactNode;
  /** Ikon dalam kotak 80px di kiri judul (Figma 6–7). */
  icon?: ReactNode;
  descriptionRole?: "status" | "alert";
  /** Halaman tanpa judul di panel biru memakai h1 di sini. */
  level?: 1 | 2;
};

export function AuthHeading({
  title,
  description,
  icon,
  descriptionRole,
  level = 1,
}: HeadingProps) {
  const Title = level === 1 ? "h1" : "h2";
  return (
    <header className={`auth-heading${icon ? " auth-heading-with-icon" : ""}`}>
      {icon && (
        <div className="auth-heading-icon" aria-hidden="true">
          {icon}
        </div>
      )}
      <div className="auth-heading-copy">
        <Title>{title}</Title>
        {description && <p role={descriptionRole}>{description}</p>}
      </div>
    </header>
  );
}
