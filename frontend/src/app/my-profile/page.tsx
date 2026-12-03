"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { AppSidebar } from "@/components/app-shell/AppSidebar";
import { AppIcon } from "@/components/app-shell/icons";
import { ApiError } from "@/lib/api";
import { fetchProfile, sectionComplete, type Profile } from "@/lib/profile";
import { useSession } from "@/lib/session";
import "./profile.css";

const birthFormat = new Intl.DateTimeFormat("id-ID", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

function StatusBadge({ complete }: { complete: boolean }) {
  return (
    <span className={`pf-status ${complete ? "complete" : "incomplete"}`}>
      {complete ? "Lengkap" : "Belum Lengkap"}
    </span>
  );
}

function InfoCard({
  title,
  subtitle,
  complete,
  children,
}: {
  title: string;
  subtitle: string;
  complete: boolean;
  children: ReactNode;
}) {
  return (
    <article className="pf-card">
      <header className="pf-card-head">
        <div>
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <StatusBadge complete={complete} />
      </header>
      <dl className="pf-rows">{children}</dl>
    </article>
  );
}

// Baris kosong memakai teks ajakan seperti di Figma ("Masukkan kotamu").
function Row({ label, value, empty }: { label: string; value?: string; empty: string }) {
  return (
    <div className="pf-row">
      <dt>{label}</dt>
      <dd className={value ? "" : "pf-empty"}>{value || empty}</dd>
    </div>
  );
}

export default function MyProfilePage() {
  const session = useSession();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!session) return;
    let active = true;
    fetchProfile(session.token)
      .then((found) => active && setProfile(found))
      .catch(
        (err) => active && setError(err instanceof ApiError ? err.message : "Profil gagal dimuat."),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [session]);

  if (!session) return null;

  const email = session.account.email;
  const name = profile?.name || session.account.full_name || "";
  const personal = sectionComplete(profile, "personal", email);
  const academic = sectionComplete(profile, "academic");
  const career = sectionComplete(profile, "career");
  const allComplete = personal && academic && career;

  return (
    <main className="dashboard-page">
      <AppSidebar active="/my-profile" role={session.account.role} />

      <section className="dashboard-main pf-main">
        <header className="pf-heading">
          <h1>Profil Saya</h1>
          <p>Kelola informasi pribadi dan preferensi kariermu.</p>
        </header>

        <section className="pf-overview">
          <div className="pf-avatar" aria-hidden="true">
            <AppIcon name="profile" size={26} />
          </div>
          <div className="pf-overview-text">
            <h2>{name || "Nama belum diisi"}</h2>
            <p>{email}</p>
            {!loading && !error && (
              <span className={`pf-status ${allComplete ? "complete" : "incomplete"}`}>
                {allComplete ? "Profil Lengkap" : "Profil Belum Lengkap"}
              </span>
            )}
          </div>
          <Link href="/edit-profile" className="pf-primary">
            {profile ? "Edit Profil" : "Lengkapi Profil"}
          </Link>
        </section>

        {loading ? (
          <p className="pf-note" role="status">
            Memuat profil…
          </p>
        ) : error ? (
          <p className="pf-error" role="alert">
            {error}
          </p>
        ) : (
          <div className="pf-grid">
            <InfoCard
              title="Informasi Pribadi"
              subtitle="Detail dasar mengenai informasi pribadimu."
              complete={personal}
            >
              <Row label="Nama Lengkap" value={name} empty="Masukkan nama lengkap" />
              <Row label="Alamat Email" value={email} empty="-" />
              <Row label="Nomor Telepon" value={profile?.phone} empty="Masukkan nomor telepon" />
              <Row
                label="Tanggal Lahir"
                value={
                  profile?.birth_date
                    ? birthFormat.format(new Date(`${profile.birth_date}T00:00:00Z`))
                    : ""
                }
                empty="Masukkan tanggal lahir"
              />
              <Row label="Lokasi" value={profile?.location} empty="Masukkan kotamu" />
            </InfoCard>

            <InfoCard
              title="Preferensi Karier"
              subtitle="Detail mengenai informasi profesionalmu."
              complete={career}
            >
              <Row
                label="Posisi Pekerjaan yang Diinginkan"
                value={profile?.career_interest}
                empty="Masukkan posisi yang diinginkan"
              />
              <Row
                label="Jenis Pekerjaan"
                value={profile?.job_type}
                empty="Pilih jenis pekerjaan"
              />
              <Row label="Industri" value={profile?.industry} empty="Masukkan industrimu" />
              <Row
                label="Lokasi yang Diinginkan"
                value={profile?.preferred_location}
                empty="Masukkan lokasi yang diinginkan"
              />
              <Row
                label="Mode Kerja"
                value={profile?.work_modes.join(", ")}
                empty="Pilih mode kerja"
              />
            </InfoCard>

            <InfoCard title="Informasi Akademik" subtitle="Detail akademikmu." complete={academic}>
              <Row label="Universitas" value={profile?.campus} empty="Masukkan universitas" />
              <Row label="Prodi" value={profile?.major} empty="Masukkan prodi" />
              <Row
                label="Semester"
                value={profile ? String(profile.semester) : ""}
                empty="Masukkan semester"
              />
            </InfoCard>
          </div>
        )}
      </section>
    </main>
  );
}
