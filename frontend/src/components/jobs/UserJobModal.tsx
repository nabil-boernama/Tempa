"use client";

import { useState, type FormEvent } from "react";
import {
  createMyJob,
  EMPLOYMENT_TYPES,
  errorText,
  extractJob,
  JOB_WORK_MODES,
  updateMyJob,
  type JobExtraction,
  type PersonalJob,
  type PersonalJobInput,
} from "@/lib/jobs";
import "./user-job-modal.css";

type Props = {
  token: string;
  onClose: () => void;
  onSaved: (job: PersonalJob) => void;
  // Diisi untuk mengubah lowongan yang sudah ada di My Jobs (langsung ke form konfirmasi).
  editing?: PersonalJob;
};

type Form = {
  title: string;
  organization: string;
  location: string;
  description: string;
  skills: string;
  source_url: string;
  employment_type: PersonalJobInput["employment_type"];
  work_mode: PersonalJobInput["work_mode"];
};

const BLANK: Form = {
  title: "",
  organization: "",
  location: "",
  description: "",
  skills: "",
  source_url: "",
  employment_type: "",
  work_mode: "",
};

function toForm(job: JobExtraction): Form {
  return {
    title: job.title,
    organization: job.organization,
    location: job.location,
    description: job.description,
    skills: job.required_skills.join(", "),
    source_url: job.source_url ?? "",
    employment_type: job.employment_type ?? "",
    work_mode: job.work_mode ?? "",
  };
}

function splitSkills(text: string) {
  const seen = new Map<string, string>();
  for (const part of text.split(/[,\n]/)) {
    const skill = part.trim().slice(0, 120);
    if (skill && !seen.has(skill.toLowerCase())) seen.set(skill.toLowerCase(), skill);
  }
  return [...seen.values()].slice(0, 30);
}

export default function UserJobModal({ token, onClose, onSaved, editing }: Props) {
  const [step, setStep] = useState<"input" | "confirm">(editing ? "confirm" : "input");
  const [mode, setMode] = useState<"text" | "url">("text");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [form, setForm] = useState<Form>(editing ? toForm(editing) : BLANK);
  const [extracted, setExtracted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function extract(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await extractJob(
        token,
        mode === "text" ? { text: text.trim() } : { source_url: url.trim() },
      );
      setForm(toForm(result));
      setExtracted(true);
      setStep("confirm");
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setBusy(false);
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const skills = splitSkills(form.skills);
    if (skills.length === 0) {
      setError("Tambahkan minimal satu skill (pisahkan dengan koma) agar lowongan bisa dianalisis.");
      return;
    }
    const input: PersonalJobInput = {
      title: form.title.trim(),
      organization: form.organization.trim(),
      location: form.location.trim(),
      description: form.description.trim(),
      required_skills: skills,
      source_url: form.source_url.trim() || null,
      employment_type: form.employment_type,
      work_mode: form.work_mode,
      status: editing?.status ?? "saved",
    };
    setBusy(true);
    setError("");
    try {
      const saved = editing
        ? await updateMyJob(token, editing.id, input)
        : await createMyJob(token, input);
      onSaved(saved);
    } catch (caught) {
      setError(errorText(caught));
      setBusy(false);
    }
  }

  function field(name: keyof Form) {
    return {
      value: form[name],
      onChange: (event: { target: { value: string } }) =>
        setForm((current) => ({ ...current, [name]: event.target.value })),
    };
  }

  return (
    <div className="job-modal-backdrop" onClick={busy ? undefined : onClose}>
      <section
        className="job-modal uj-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="uj-title"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          type="button"
          className="job-modal-close"
          onClick={onClose}
          disabled={busy}
          aria-label="Tutup"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="m18 6-12 12M6 6l12 12" />
          </svg>
        </button>

        <h2 id="uj-title">{editing ? "Ubah lowongan" : "Tambah lowongan sendiri"}</h2>

        {step === "input" ? (
          <form onSubmit={extract} className="uj-form">
            <p className="uj-lead">
              Tempel teks lowongan atau tautannya. AI akan mengisi posisi, perusahaan, dan skill
              yang dibutuhkan, lalu kamu periksa dulu sebelum disimpan.
            </p>

            <div className="uj-tabs" role="tablist" aria-label="Sumber lowongan">
              <button
                type="button"
                role="tab"
                aria-selected={mode === "text"}
                className={mode === "text" ? "active" : ""}
                onClick={() => setMode("text")}
              >
                Tempel teks
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "url"}
                className={mode === "url" ? "active" : ""}
                onClick={() => setMode("url")}
              >
                Tautan
              </button>
            </div>

            {mode === "text" ? (
              <label className="uj-label">
                Teks lowongan
                <textarea
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  placeholder="Tempel deskripsi lowongan di sini..."
                  rows={9}
                  maxLength={15000}
                  minLength={25}
                  required
                />
              </label>
            ) : (
              <label className="uj-label">
                Tautan lowongan
                <input
                  type="url"
                  value={url}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://..."
                  pattern="https://.*"
                  title="Gunakan tautan yang diawali https://"
                  required
                />
                <small>
                  Hanya tautan HTTPS publik. Beberapa situs menampilkan isi lewat JavaScript
                  sehingga tidak terbaca; jika gagal, tempel teksnya.
                </small>
              </label>
            )}

            {error ? (
              <p className="uj-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="uj-actions">
              <button
                type="button"
                className="uj-secondary"
                disabled={busy}
                onClick={() => {
                  setForm(BLANK);
                  setExtracted(false);
                  setStep("confirm");
                  setError("");
                }}
              >
                Isi manual
              </button>
              <button type="submit" className="uj-primary" disabled={busy}>
                {busy ? "Mengekstrak lowongan..." : "Ekstrak lowongan"}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={save} className="uj-form">
            <p className="uj-lead">
              Periksa dan perbaiki isian di bawah. Skill dipakai untuk menghitung kecocokan dengan
              CV kamu.
            </p>

            {extracted ? (
              <p className="uj-assumptions">
                Hasil ekstraksi AI bisa keliru atau tidak lengkap. Tambahkan skill yang tersirat
                dari tanggung jawab bila perlu.
              </p>
            ) : null}

            <label className="uj-label">
              Posisi
              <input {...field("title")} required maxLength={200} />
            </label>
            <div className="uj-row">
              <label className="uj-label">
                Perusahaan
                <input {...field("organization")} maxLength={180} placeholder="Tidak disebutkan" />
              </label>
              <label className="uj-label">
                Lokasi
                <input {...field("location")} maxLength={120} placeholder="Tidak disebutkan" />
              </label>
            </div>
            <div className="uj-row">
              <label className="uj-label">
                Jenis pekerjaan
                <select {...field("employment_type")}>
                  <option value="">Belum diketahui</option>
                  {EMPLOYMENT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </label>
              <label className="uj-label">
                Mode kerja
                <select {...field("work_mode")}>
                  <option value="">Belum diketahui</option>
                  {JOB_WORK_MODES.map((mode) => (
                    <option key={mode} value={mode}>
                      {mode}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <label className="uj-label">
              Deskripsi
              <textarea {...field("description")} required rows={6} maxLength={5000} />
            </label>
            <label className="uj-label">
              Skill yang dibutuhkan (pisahkan dengan koma)
              <textarea {...field("skills")} required rows={3} />
            </label>
            <label className="uj-label">
              Tautan sumber (opsional)
              <input {...field("source_url")} type="url" placeholder="https://..." />
            </label>

            {error ? (
              <p className="uj-error" role="alert">
                {error}
              </p>
            ) : null}

            <div className="uj-actions">
              {!editing ? (
                <button
                  type="button"
                  className="uj-secondary"
                  onClick={() => {
                    setStep("input");
                    setError("");
                  }}
                  disabled={busy}
                >
                  Kembali
                </button>
              ) : null}
              <button type="submit" className="uj-primary" disabled={busy}>
                {busy ? "Menyimpan..." : "Simpan lowongan"}
              </button>
            </div>
          </form>
        )}
      </section>
    </div>
  );
}
