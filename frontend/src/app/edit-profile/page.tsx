"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { AppSidebar } from "@/components/app-shell/AppSidebar";
import { AppIcon } from "@/components/app-shell/icons";
import { ApiError } from "@/lib/api";
import { fetchProfile, saveProfile, WORK_MODES, type Profile, type WorkMode } from "@/lib/profile";
import { useSession } from "@/lib/session";
import "../my-profile/profile.css";

const JOB_TYPES = ["Internship", "Full-time", "Part-time", "Freelance", "Kontrak"];

type TextField =
  | "name"
  | "phone"
  | "birth_date"
  | "location"
  | "campus"
  | "major"
  | "semester"
  | "career_interest"
  | "job_type"
  | "industry"
  | "preferred_location";

type ProfileForm = Record<TextField, string> & { work_modes: WorkMode[] };
type FieldErrors = Partial<Record<TextField, string>>;

const emptyForm: ProfileForm = {
  name: "",
  phone: "",
  birth_date: "",
  location: "",
  campus: "",
  major: "",
  semester: "",
  career_interest: "",
  job_type: "",
  industry: "",
  preferred_location: "",
  work_modes: [],
};

function toForm(profile: Profile | null): ProfileForm {
  if (!profile) return emptyForm;
  return {
    name: profile.name,
    phone: profile.phone,
    birth_date: profile.birth_date ?? "",
    location: profile.location,
    campus: profile.campus,
    major: profile.major,
    semester: String(profile.semester),
    career_interest: profile.career_interest,
    job_type: profile.job_type,
    industry: profile.industry,
    preferred_location: profile.preferred_location,
    work_modes: profile.work_modes,
  };
}

const today = () => new Date().toISOString().slice(0, 10);

// Aturan sama dengan ProfileData di backend (backend/app/api/profile.py).
function validate(form: ProfileForm): FieldErrors {
  const errors: FieldErrors = {};
  const required: [TextField, string][] = [
    ["name", "Nama lengkap wajib diisi."],
    ["campus", "Universitas wajib diisi."],
    ["major", "Prodi wajib diisi."],
  ];
  for (const [field, message] of required) if (!form[field].trim()) errors[field] = message;
  const semester = form.semester.trim();
  if (!semester) errors.semester = "Semester wajib diisi.";
  else if (!/^\d+$/.test(semester) || Number(semester) > 20)
    errors.semester = "Semester berupa angka 0–20.";
  const phone = form.phone.trim();
  if (phone && !/^\+?[0-9][0-9 -]{6,28}$/.test(phone))
    errors.phone = "Nomor telepon berupa angka, boleh diawali +, contoh 0812 3456 7890.";
  if (form.birth_date && (form.birth_date < "1940-01-01" || form.birth_date > today()))
    errors.birth_date = "Tanggal lahir tidak valid.";
  return errors;
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="pf-field">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <span id={`${id}-error`} className="pf-field-error">
          {error}
        </span>
      ) : (
        hint && (
          <span id={`${id}-hint`} className="pf-field-hint">
            {hint}
          </span>
        )
      )}
    </div>
  );
}

export default function EditProfilePage() {
  const router = useRouter();
  const session = useSession();
  const [form, setForm] = useState<ProfileForm>(emptyForm);
  const [saved, setSaved] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!session) return;
    let active = true;
    fetchProfile(session.token)
      .then((profile) => {
        if (!active) return;
        const next = toForm(profile);
        // Nama dari pendaftaran dipakai sebagai isian awal bila profil belum punya nama.
        if (!next.name && session.account.full_name) next.name = session.account.full_name;
        setSaved(profile);
        setForm(next);
      })
      .catch(
        (err) =>
          active && setLoadError(err instanceof ApiError ? err.message : "Profil gagal dimuat."),
      )
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [session]);

  function update(field: TextField, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setMessage("");
  }

  function toggleMode(mode: WorkMode) {
    setForm((current) => ({
      ...current,
      work_modes: current.work_modes.includes(mode)
        ? current.work_modes.filter((item) => item !== mode)
        : WORK_MODES.filter((item) => item === mode || current.work_modes.includes(item)),
    }));
    setMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!session || saving) return;
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      setMessage("Periksa kembali isian yang ditandai.");
      return;
    }
    setSaving(true);
    setMessage("");
    try {
      await saveProfile(session.token, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        birth_date: form.birth_date || null,
        location: form.location.trim(),
        campus: form.campus.trim(),
        major: form.major.trim(),
        semester: Number(form.semester.trim()),
        career_interest: form.career_interest.trim(),
        // Tidak ada di Figma; nilai lama tetap disimpan.
        six_month_goal: saved?.six_month_goal ?? "",
        job_type: form.job_type,
        industry: form.industry.trim(),
        preferred_location: form.preferred_location.trim(),
        work_modes: form.work_modes,
      });
      router.push("/my-profile");
    } catch (err) {
      setMessage(err instanceof ApiError ? err.message : "Profil gagal disimpan.");
      setSaving(false);
    }
  }

  if (!session) return null;

  const input = (
    field: TextField,
    label: string,
    placeholder: string,
    options: { type?: string; maxLength?: number; hint?: string } = {},
  ) => {
    const id = `pf-${field}`;
    const error = errors[field];
    return (
      <Field id={id} label={label} error={error} hint={options.hint}>
        <input
          id={id}
          type={options.type ?? "text"}
          value={form[field]}
          placeholder={placeholder}
          maxLength={options.maxLength}
          max={options.type === "date" ? today() : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : options.hint ? `${id}-hint` : undefined}
          onChange={(event) => update(field, event.target.value)}
        />
      </Field>
    );
  };

  return (
    <main className="dashboard-page">
      <AppSidebar active="/my-profile" role={session.account.role} />

      <section className="dashboard-main pf-main">
        <header className="pf-heading-row">
          <div className="pf-heading">
            <h1>Profil Saya</h1>
            <p>Kelola informasi pribadi dan preferensi kariermu.</p>
          </div>
          <div className="pf-avatar" aria-hidden="true">
            <AppIcon name="profile" size={26} />
          </div>
        </header>

        {loading ? (
          <p className="pf-note" role="status">
            Memuat profil…
          </p>
        ) : loadError ? (
          <div className="pf-error" role="alert">
            <p>{loadError}</p>
            <Link href="/my-profile">Kembali ke Profil Saya</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate>
            <div className="pf-form-grid">
              <div className="pf-form-column">
                <section className="pf-form-card" aria-labelledby="pf-personal">
                  <h2 id="pf-personal">Informasi Pribadi</h2>
                  {input("name", "Nama Lengkap", "Masukkan nama lengkap", { maxLength: 120 })}
                  <Field id="pf-email" label="Alamat Email" hint="Email akun tidak bisa diubah.">
                    <input
                      id="pf-email"
                      type="email"
                      value={session.account.email}
                      readOnly
                      aria-describedby="pf-email-hint"
                    />
                  </Field>
                  {input("phone", "Nomor Telepon", "Contoh: 0812 3456 7890", {
                    type: "tel",
                    maxLength: 30,
                  })}
                  {input("birth_date", "Tanggal Lahir", "", { type: "date" })}
                  {input("location", "Lokasi", "Masukkan kotamu", { maxLength: 120 })}
                </section>

                <section className="pf-form-card" aria-labelledby="pf-academic">
                  <h2 id="pf-academic">Informasi Akademik</h2>
                  {input("campus", "Universitas", "Masukkan universitas", { maxLength: 180 })}
                  {input("major", "Prodi", "Masukkan prodi", { maxLength: 180 })}
                  {input("semester", "Semester", "0–20", { type: "number" })}
                </section>
              </div>

              <section className="pf-form-card" aria-labelledby="pf-career">
                <h2 id="pf-career">Preferensi Karier</h2>
                {input(
                  "career_interest",
                  "Posisi Pekerjaan yang Diinginkan",
                  "Masukkan posisi yang diinginkan",
                  { maxLength: 300 },
                )}
                <Field id="pf-job_type" label="Jenis Pekerjaan">
                  <select
                    id="pf-job_type"
                    value={form.job_type}
                    onChange={(event) => update("job_type", event.target.value)}
                  >
                    <option value="">Pilih jenis pekerjaan</option>
                    {JOB_TYPES.map((type) => (
                      <option key={type}>{type}</option>
                    ))}
                  </select>
                </Field>
                {input("industry", "Industri", "Masukkan industrimu", { maxLength: 120 })}
                {input("preferred_location", "Lokasi yang Diinginkan", "Masukkan lokasi", {
                  maxLength: 120,
                })}
                <fieldset className="pf-field">
                  <legend>Mode Kerja</legend>
                  <div className="pf-modes">
                    {WORK_MODES.map((mode) => (
                      <button
                        type="button"
                        key={mode}
                        className={`pf-mode ${mode.toLowerCase()}`}
                        aria-pressed={form.work_modes.includes(mode)}
                        onClick={() => toggleMode(mode)}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                </fieldset>
              </section>
            </div>

            {message && (
              <p className="pf-error" role="alert" style={{ marginTop: 16 }}>
                {message}
              </p>
            )}

            <div className="pf-actions">
              <button
                type="button"
                className="pf-danger"
                onClick={() => router.push("/my-profile")}
                disabled={saving}
              >
                Batalkan Perubahan
              </button>
              <button type="submit" className="pf-primary" disabled={saving}>
                {saving ? "Menyimpan…" : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        )}
      </section>
    </main>
  );
}
