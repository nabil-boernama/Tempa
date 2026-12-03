"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  createJob,
  errorText,
  listAdminJobs,
  setJobActive,
  updateJob,
  type AdminJob,
  type JobInput,
} from "@/lib/admin";
import { EMPLOYMENT_TYPES, JOB_WORK_MODES } from "@/lib/jobs";

type Filter = "all" | "active" | "inactive";
type Editing = { mode: "new" } | { mode: "edit"; job: AdminJob } | null;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

function today() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

function emptyJob(): JobInput {
  return {
    title: "",
    organization: "",
    unit: "",
    location: "",
    description: "",
    skill_tags: [],
    skill_basis: "curator",
    application_opens: today(),
    application_deadline: today(),
    source_url: "",
    verified_on: today(),
    employment_type: "Internship",
    work_mode: "",
    active: true,
  };
}

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function JobsPanel({ token }: { token: string }) {
  const [jobs, setJobs] = useState<AdminJob[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [editing, setEditing] = useState<Editing>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    listAdminJobs(token)
      .then((list) => active && setJobs(list))
      .catch((error) => active && setLoadError(errorText(error)));
    return () => {
      active = false;
    };
  }, [token]);

  const visible = useMemo(() => {
    if (!jobs) return [];
    const needle = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (filter === "active" && !job.active) return false;
      if (filter === "inactive" && job.active) return false;
      if (!needle) return true;
      return [job.title, job.organization, job.location, job.id]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [jobs, query, filter]);

  function replaceJob(saved: AdminJob) {
    setJobs((current) => {
      if (!current) return [saved];
      const exists = current.some((job) => job.id === saved.id);
      return exists
        ? current.map((job) => (job.id === saved.id ? saved : job))
        : [saved, ...current];
    });
  }

  async function toggle(job: AdminJob) {
    setBusyId(job.id);
    setNotice("");
    try {
      const saved = await setJobActive(token, job.id, !job.active);
      replaceJob(saved);
      setNotice(
        saved.active
          ? `"${saved.title}" aktif lagi dan tampil di katalog.`
          : `"${saved.title}" dinonaktifkan dan tidak tampil di katalog.`,
      );
    } catch (error) {
      setNotice(errorText(error));
    } finally {
      setBusyId(null);
    }
  }

  const activeCount = jobs?.filter((job) => job.active).length ?? 0;

  return (
    <>
        {editing ? (
          <JobForm
            key={editing.mode === "edit" ? editing.job.id : "new"}
            token={token}
            initial={editing.mode === "edit" ? editing.job : null}
            onCancel={() => setEditing(null)}
            onSaved={(saved, created) => {
              replaceJob(saved);
              setEditing(null);
              setNotice(
                created ? `"${saved.title}" ditambahkan.` : `"${saved.title}" disimpan.`,
              );
            }}
          />
        ) : null}

        <section className="admin-card">
          <div className="admin-toolbar">
            <div>
              <h2>Daftar lowongan</h2>
              <p className="admin-muted">
                {jobs
                  ? `${jobs.length} lowongan, ${activeCount} aktif. Lowongan nonaktif disembunyikan dari katalog pengguna.`
                  : "Memuat lowongan…"}
              </p>
            </div>
            <button
              type="button"
              className="admin-primary-button"
              onClick={() => {
                setNotice("");
                setEditing({ mode: "new" });
              }}
            >
              Tambah lowongan
            </button>
          </div>

          <div className="admin-filters">
            <input
              type="search"
              className="admin-search"
              placeholder="Cari judul, organisasi, lokasi, atau ID"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label="Cari lowongan"
            />
            <div className="admin-segment" role="group" aria-label="Filter status">
              {FILTERS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={filter === item.value}
                  onClick={() => setFilter(item.value)}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {notice ? (
            <p className="admin-notice" role="status">
              {notice}
            </p>
          ) : null}
          {loadError ? <p className="login-message error">{loadError}</p> : null}

          {jobs && visible.length === 0 ? (
            <p className="admin-muted admin-empty">Tidak ada lowongan yang cocok.</p>
          ) : null}

          {visible.length > 0 ? (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Lowongan</th>
                    <th>Lokasi</th>
                    <th>Tenggat</th>
                    <th>Status</th>
                    <th aria-label="Aksi" />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((job) => (
                    <tr key={job.id} className={job.active ? undefined : "admin-row-inactive"}>
                      <td>
                        <strong>{job.title}</strong>
                        <span className="admin-muted">
                          {job.organization}
                          {job.unit ? ` · ${job.unit}` : ""}
                        </span>
                      </td>
                      <td>
                        {job.location}
                        <span className="admin-muted">
                          {[job.employment_type, job.work_mode].filter(Boolean).join(" · ")}
                        </span>
                      </td>
                      <td className="admin-nowrap">
                        {formatDate(job.application_deadline)}
                        {job.application_deadline < today() ? (
                          <span className="admin-muted">Sudah lewat</span>
                        ) : null}
                      </td>
                      <td>
                        <span className={`admin-badge ${job.active ? "on" : "off"}`}>
                          {job.active ? "Aktif" : "Nonaktif"}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-ghost-button"
                            onClick={() => {
                              setNotice("");
                              setEditing({ mode: "edit", job });
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="admin-ghost-button"
                            disabled={busyId === job.id}
                            onClick={() => toggle(job)}
                          >
                            {job.active ? "Nonaktifkan" : "Aktifkan"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
    </>
  );
}

function JobForm({
  token,
  initial,
  onCancel,
  onSaved,
}: {
  token: string;
  initial: AdminJob | null;
  onCancel: () => void;
  onSaved: (job: AdminJob, created: boolean) => void;
}) {
  const [job, setJob] = useState<JobInput>(() => {
    if (!initial) return emptyJob();
    const fields: Partial<AdminJob> = { ...initial };
    delete fields.id;
    return fields as JobInput;
  });
  const [tags, setTags] = useState(initial ? initial.skill_tags.join(", ") : "");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  function set<K extends keyof JobInput>(name: K, value: JobInput[K]) {
    setJob((current) => ({ ...current, [name]: value }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const skill_tags = tags
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
    if (skill_tags.length === 0) {
      setError("Isi minimal satu skill, pisahkan dengan koma.");
      return;
    }
    if (job.application_deadline < job.application_opens) {
      setError("Tenggat pendaftaran tidak boleh sebelum tanggal dibuka.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = { ...job, skill_tags };
      const saved = initial
        ? await updateJob(token, initial.id, payload)
        : await createJob(token, payload);
      onSaved(saved, !initial);
    } catch (caught) {
      setError(errorText(caught));
      setSaving(false);
    }
  }

  return (
    <section className="admin-card">
      <h2>{initial ? "Edit lowongan" : "Tambah lowongan"}</h2>
      {initial ? <p className="admin-muted">ID {initial.id}</p> : null}
      <form className="admin-form" onSubmit={submit}>
        <label>
          Judul posisi
          <input
            required
            maxLength={200}
            value={job.title}
            onChange={(e) => set("title", e.target.value)}
          />
        </label>
        <label>
          Organisasi
          <input
            required
            maxLength={180}
            value={job.organization}
            onChange={(e) => set("organization", e.target.value)}
          />
        </label>
        <label>
          Unit <span className="admin-muted">(opsional)</span>
          <input maxLength={240} value={job.unit} onChange={(e) => set("unit", e.target.value)} />
        </label>
        <label>
          Lokasi
          <input
            required
            maxLength={120}
            value={job.location}
            onChange={(e) => set("location", e.target.value)}
          />
        </label>
        <label>
          Jenis pekerjaan
          <select
            value={job.employment_type}
            onChange={(e) => set("employment_type", e.target.value as JobInput["employment_type"])}
          >
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mode kerja
          <select
            value={job.work_mode}
            onChange={(e) => set("work_mode", e.target.value as JobInput["work_mode"])}
          >
            <option value="">Belum diketahui</option>
            {JOB_WORK_MODES.map((mode) => (
              <option key={mode} value={mode}>
                {mode}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-form-wide">
          Deskripsi
          <textarea
            required
            rows={4}
            maxLength={5000}
            value={job.description}
            onChange={(e) => set("description", e.target.value)}
          />
        </label>
        <label className="admin-form-wide">
          Skill yang dibutuhkan <span className="admin-muted">(pisahkan dengan koma)</span>
          <input
            required
            value={tags}
            placeholder="SQL, Python, Komunikasi"
            onChange={(e) => setTags(e.target.value)}
          />
        </label>
        <label>
          Sumber skill
          <select
            value={job.skill_basis}
            onChange={(e) => set("skill_basis", e.target.value as JobInput["skill_basis"])}
          >
            <option value="curator">Disusun kurator</option>
            <option value="posting">Tertulis di lowongan</option>
          </select>
        </label>
        <label>
          URL sumber
          <input
            required
            type="url"
            placeholder="https://"
            value={job.source_url}
            onChange={(e) => set("source_url", e.target.value)}
          />
        </label>
        <label>
          Dibuka
          <input
            required
            type="date"
            value={job.application_opens}
            onChange={(e) => set("application_opens", e.target.value)}
          />
        </label>
        <label>
          Tenggat
          <input
            required
            type="date"
            value={job.application_deadline}
            onChange={(e) => set("application_deadline", e.target.value)}
          />
        </label>
        <label>
          Diverifikasi pada
          <input
            required
            type="date"
            value={job.verified_on}
            onChange={(e) => set("verified_on", e.target.value)}
          />
        </label>
        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={job.active}
            onChange={(e) => set("active", e.target.checked)}
          />
          Tampilkan di katalog pengguna
        </label>

        {error ? <p className="login-message error admin-form-wide">{error}</p> : null}

        <div className="admin-form-actions admin-form-wide">
          <button type="button" className="admin-ghost-button" onClick={onCancel}>
            Batal
          </button>
          <button type="submit" className="admin-primary-button" disabled={saving}>
            {saving ? "Menyimpan…" : initial ? "Simpan perubahan" : "Tambah lowongan"}
          </button>
        </div>
      </form>
    </section>
  );
}
