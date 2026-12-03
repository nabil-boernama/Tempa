"use client";

// Simulasi Wawancara: pilih lowongan (Figma 16). Tab Lowongan Tempa (katalog kurasi) dan
// Lowongan Saya (My Jobs), memakai kartu my-jobs-* yang sama dengan Daftar Lowongan Saya.

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  formatDate,
  initialOf,
  jobTags,
  type CuratedJob,
  type PersonalJob,
} from "@/lib/jobs";
import { Icon } from "./InterviewUI";

const MAX_DESCRIPTION = 3500;

export type Prepared = {
  title: string;
  description: string;
  cvId: string | null;
  organization: string;
  catalogId: string | null;
  personalJobId: string | null;
};

type Tab = "catalog" | "mine";
type Sort = "newest" | "deadline" | "title";

type Card = {
  key: string;
  title: string;
  organization: string;
  tags: string[];
  description: string;
  skills: string[];
  dateLabel: string;
  /** Untuk urutan: tanggal terbaru dan tenggat (kosong bila tidak ada). */
  newest: string;
  deadline: string;
  catalogId: string | null;
  personalJobId: string | null;
};

function catalogCard(job: CuratedJob): Card {
  return {
    key: `c-${job.id}`,
    title: job.title,
    organization: job.organization,
    tags: jobTags(job),
    description: job.description,
    skills: job.skill_tags,
    dateLabel: `Tenggat ${formatDate(job.application_deadline)}`,
    newest: job.application_opens,
    deadline: job.application_deadline,
    catalogId: job.id,
    personalJobId: null,
  };
}

function personalCard(job: PersonalJob): Card {
  return {
    key: `p-${job.id}`,
    title: job.title,
    organization: job.organization,
    tags: jobTags(job),
    description: job.description,
    skills: job.required_skills,
    dateLabel: `Disimpan ${formatDate(job.created_at)}`,
    newest: job.created_at,
    deadline: "",
    catalogId: job.catalog_id,
    personalJobId: job.id,
  };
}

function jobContext(card: Card): string {
  const skills = card.skills.length ? `\nKeahlian: ${card.skills.join(", ")}` : "";
  return `${card.description}${skills}`.trim().slice(0, MAX_DESCRIPTION);
}

export function JobPicker({
  catalog,
  catalogError,
  personal,
  personalError,
  cv,
  unfinished,
  starting,
  error,
  onChoose,
}: {
  catalog: CuratedJob[] | null;
  catalogError: string;
  personal: PersonalJob[] | null;
  personalError: string;
  cv: { id: string; filename: string } | null;
  /** Jumlah sesi yang belum selesai (dilanjutkan dari Riwayat Wawancara). */
  unfinished: number;
  starting: boolean;
  error: string;
  onChoose: (choice: Prepared) => void;
}) {
  const [tab, setTab] = useState<Tab>("catalog");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<Sort>("newest");
  const [useCv, setUseCv] = useState(true);
  const [customOpen, setCustomOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const cvId = cv && useCv ? cv.id : null;

  const source = tab === "catalog" ? catalog : personal;
  const sourceError = tab === "catalog" ? catalogError : personalError;

  const cards = useMemo(() => {
    const list = (tab === "catalog" ? catalog : personal) ?? [];
    const mapped = list.map((job) =>
      tab === "catalog" ? catalogCard(job as CuratedJob) : personalCard(job as PersonalJob),
    );
    const query = search.trim().toLocaleLowerCase("id-ID");
    return mapped
      .filter(
        (card) =>
          !query ||
          `${card.title} ${card.organization}`.toLocaleLowerCase("id-ID").includes(query),
      )
      .sort((a, b) => {
        if (sort === "title") return a.title.localeCompare(b.title, "id-ID");
        if (sort === "deadline" && a.deadline && b.deadline) {
          return a.deadline.localeCompare(b.deadline);
        }
        return b.newest.localeCompare(a.newest);
      });
  }, [tab, catalog, personal, search, sort]);

  function choose(card: Card) {
    onChoose({
      title: card.title,
      description: jobContext(card),
      cvId,
      organization: card.organization,
      catalogId: card.catalogId,
      personalJobId: card.personalJobId,
    });
  }

  function submitCustom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    onChoose({
      title: title.trim(),
      description: description.trim(),
      cvId,
      organization: "",
      catalogId: null,
      personalJobId: null,
    });
  }

  function switchTab(next: Tab) {
    setTab(next);
    if (next === "mine" && sort === "deadline") setSort("newest");
  }

  return (
    <>
      <div className="my-jobs-tabs">
        <button
          type="button"
          className={tab === "catalog" ? "active" : ""}
          onClick={() => switchTab("catalog")}
          aria-pressed={tab === "catalog"}
        >
          <Icon name="saved" size={24} />
          <span>Lowongan Tempa</span>
          <span className="my-jobs-count">{catalog?.length ?? 0}</span>
        </button>
        <button
          type="button"
          className={tab === "mine" ? "active" : ""}
          onClick={() => switchTab("mine")}
          aria-pressed={tab === "mine"}
        >
          <Icon name="briefcase" size={24} />
          <span>Lowongan Saya</span>
          <span className="my-jobs-count">{personal?.length ?? 0}</span>
        </button>
      </div>

      <div className="my-jobs-toolbar">
        <label className="my-jobs-search">
          <Icon name="search" size={24} />
          <input
            type="search"
            placeholder="Cari berdasarkan posisi atau perusahaan..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
        <label className="my-jobs-sort">
          <span className="iv-sr-only">Urutkan lowongan</span>
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="newest">Urutkan: Terbaru</option>
            {tab === "catalog" && <option value="deadline">Urutkan: Tenggat Terdekat</option>}
            <option value="title">Urutkan: Judul A–Z</option>
          </select>
        </label>
      </div>

      <div className="iv-picker-notes">
        {cv ? (
          <label className="iv-check">
            <input
              type="checkbox"
              checked={useCv}
              onChange={(event) => setUseCv(event.target.checked)}
            />
            Sesuaikan pertanyaan dengan CV terkonfirmasi ({cv.filename})
          </label>
        ) : (
          <p className="iv-muted">
            Belum ada CV terkonfirmasi. <Link href="/my-cv">Unggah dan konfirmasi CV</Link> agar
            pertanyaan lebih personal.
          </p>
        )}
        {unfinished > 0 && (
          <p className="iv-muted">
            Ada {unfinished} sesi yang belum selesai.{" "}
            <Link href="/interview-history">Lanjutkan dari Riwayat Wawancara</Link>
          </p>
        )}
      </div>

      {error && (
        <p className="iv-error" role="alert">
          {error}
        </p>
      )}

      <div className="my-jobs-list">
        {sourceError ? (
          <div className="my-jobs-empty">
            <Icon name="briefcase" size={32} />
            <h2>Lowongan gagal dimuat</h2>
            <p>{sourceError} Kamu tetap bisa mengetik posisi sendiri di bawah.</p>
          </div>
        ) : source === null ? (
          <div className="my-jobs-empty" aria-busy="true">
            <p>Memuat lowongan...</p>
          </div>
        ) : cards.length > 0 ? (
          cards.map((card) => (
            <article className="my-job-card" key={card.key}>
              <div className="my-job-logo">
                {card.organization ? (
                  initialOf(card.organization)
                ) : (
                  <Icon name="building" size={26} />
                )}
              </div>
              <div className="my-job-content">
                <div className="my-job-heading">
                  <div>
                    <h2>{card.title}</h2>
                    <p>{card.organization || "Perusahaan tidak disebutkan"}</p>
                  </div>
                  <span className="my-job-match">8 pertanyaan</span>
                </div>
                {card.tags.length > 0 && (
                  <div className="my-job-tags">
                    {card.tags.map((tag) => (
                      <span key={tag}>{tag}</span>
                    ))}
                  </div>
                )}
                {card.description && (
                  <p className="my-job-description iv-clamp">{card.description}</p>
                )}
                <div className="my-job-footer">
                  <span>
                    <Icon name="calendar" size={19} />
                    {card.dateLabel}
                  </span>
                  <button
                    type="button"
                    className="iv-start-link"
                    onClick={() => choose(card)}
                    disabled={starting}
                  >
                    Mulai Wawancara <span aria-hidden="true">→</span>
                  </button>
                </div>
              </div>
            </article>
          ))
        ) : (
          <div className="my-jobs-empty">
            <Icon name="briefcase" size={32} />
            <h2>
              {search
                ? "Tidak ada lowongan ditemukan"
                : tab === "catalog"
                  ? "Belum ada lowongan Tempa yang dibuka"
                  : "Belum ada lowongan tersimpan"}
            </h2>
            <p>
              {search
                ? "Coba gunakan kata kunci pencarian yang berbeda."
                : tab === "catalog"
                  ? "Lowongan kurasi baru akan muncul di sini."
                  : "Simpan lowongan dari katalog atau tambahkan sendiri di Lowongan Saya."}
            </p>
            {search ? (
              <button type="button" onClick={() => setSearch("")}>
                Hapus pencarian
              </button>
            ) : tab === "mine" ? (
              <Link href="/my-jobs" className="iv-empty-link">
                Buka Lowongan Saya
              </Link>
            ) : null}
          </div>
        )}
      </div>

      <section className="iv-card iv-custom">
        <div className="iv-custom-head">
          <div>
            <h2>Posisi tidak ada di daftar?</h2>
            <p className="iv-muted">Ketik posisi yang kamu incar untuk latihan bebas.</p>
          </div>
          {!customOpen && (
            <button type="button" className="iv-secondary" onClick={() => setCustomOpen(true)}>
              Ketik posisi sendiri
            </button>
          )}
        </div>
        {customOpen && (
          <form className="iv-form" onSubmit={submitCustom}>
            <div className="iv-field">
              <label htmlFor="iv-title">Posisi yang dituju</label>
              <input
                id="iv-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Contoh: Backend Engineer Intern"
                maxLength={200}
                autoFocus
              />
            </div>
            <div className="iv-field">
              <label htmlFor="iv-description">Deskripsi lowongan (opsional)</label>
              <textarea
                id="iv-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Tempel deskripsi atau kualifikasi lowongan agar pertanyaan lebih spesifik."
                maxLength={MAX_DESCRIPTION}
                rows={4}
              />
            </div>
            <button type="submit" className="iv-primary" disabled={starting || !title.trim()}>
              Lanjut ke persiapan
            </button>
          </form>
        )}
      </section>
    </>
  );
}
