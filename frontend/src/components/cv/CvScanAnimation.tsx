"use client";

import { useEffect, useState } from "react";
import "./cv-scan.css";

// Animasi "kertas dipindai" saat CV (atau dokumen lain) sedang diekstrak AI.
// Gaya visual diadaptasi dari SceneDocScan/SceneCv di halaman landing, tetapi CSS-nya
// berdiri sendiri (prefix `cvs-`) agar landing dan aplikasi bisa berubah terpisah.
// Animasi ini tidak tahu progres sebenarnya: tidak ada persentase palsu, dan langkah
// terakhir ditahan sampai pemanggil melepas komponen.

export type CvScanStep = { at: number; text: string };

export const CV_SCAN_STEPS: CvScanStep[] = [
  { at: 0, text: "Membaca PDF…" },
  { at: 5, text: "Mengenali bagian CV…" },
  { at: 12, text: "Mengekstrak keterampilan, pengalaman, dan pendidikan…" },
  { at: 22, text: "Menyusun hasil…" },
  { at: 50, text: "Masih memproses, CV yang panjang bisa butuh waktu lebih lama…" },
];

const LINE_WIDTHS = [92, 78, 85, 64, 88, 72, 58, 80];
const CHIP_WIDTHS = [64, 86, 52, 74, 96, 60];

type Props = {
  /** Nama file yang sedang diproses, ditampilkan di kertas. */
  fileName?: string;
  /** Jika diisi, komponen menampilkan tahap unggah dengan persentase nyata dari XHR. */
  uploadPercent?: number | null;
  /** Langkah status berdasarkan detik sejak ekstraksi dimulai. */
  steps?: CvScanStep[];
  /** Petunjuk durasi di bawah status. */
  hint?: string;
  /** Label kelompok chip placeholder. */
  chipsLabel?: string;
};

export function CvScanAnimation({
  fileName,
  uploadPercent = null,
  steps = CV_SCAN_STEPS,
  hint = "Biasanya 10–40 detik. Jangan tutup halaman ini.",
  chipsLabel = "Keterampilan",
}: Props) {
  const uploading = uploadPercent !== null;
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (uploading) return;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [uploading]);

  const stepIndex = uploading
    ? -1
    : steps.reduce((found, step, index) => (elapsed >= step.at ? index : found), 0);
  const dotIndex = Math.min(stepIndex, 3);
  const statusText = uploading
    ? `Mengunggah PDF… ${uploadPercent}%`
    : (steps[stepIndex]?.text ?? "Memproses…");

  return (
    <div className={`cvs${uploading ? " is-uploading" : ""}`}>
      <div className="cvs-stage" aria-hidden="true">
        <div className="cvs-paper">
          <div className="cvs-paper-head">
            <span className="cvs-pdf">PDF</span>
            <span className="cvs-filename" title={fileName}>
              {fileName || "CV.pdf"}
            </span>
          </div>
          <span className="cvs-title" />
          <span className="cvs-subtitle" />
          <span className="cvs-section" />
          {LINE_WIDTHS.slice(0, 3).map((width, i) => (
            <span key={`a${i}`} className="cvs-line" style={{ width: `${width}%` }} />
          ))}
          <span className="cvs-section" />
          {LINE_WIDTHS.slice(3).map((width, i) => (
            <span key={`b${i}`} className="cvs-line" style={{ width: `${width}%` }} />
          ))}
          {!uploading && <span className="cvs-laser" />}
        </div>
      </div>

      <div className="cvs-info">
        <p className="cvs-status" role="status" aria-live="polite">
          <span className="cvs-dot" aria-hidden="true" />
          {statusText}
        </p>

        {uploading ? (
          <div className="cvs-upload-track" aria-hidden="true">
            <div className="cvs-upload-bar" style={{ width: `${uploadPercent}%` }} />
          </div>
        ) : (
          <ol className="cvs-steps" aria-hidden="true">
            {steps.slice(0, 4).map((step, index) => (
              <li
                key={step.text}
                className={index < dotIndex ? "is-done" : index === dotIndex ? "is-on" : ""}
              />
            ))}
          </ol>
        )}

        <p className="cvs-hint">{hint}</p>

        {!uploading && (
          <div className="cvs-chips-wrap" aria-hidden="true">
            <p className="cvs-label">{chipsLabel}</p>
            <div className="cvs-chips">
              {CHIP_WIDTHS.map((width, i) => (
                <span
                  key={i}
                  className="cvs-chip"
                  style={{ width: width, animationDelay: `${3 + i * 2.6}s, ${3 + i * 2.6}s` }}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
