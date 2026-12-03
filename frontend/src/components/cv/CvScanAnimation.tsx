"use client";

import { useEffect, useState, type CSSProperties } from "react";
import "./cv-scan.css";

// Animasi menunggu saat CV diunggah dan diekstrak AI. Tata letaknya mengikuti adegan
// "Hasil ekstraksi" (SceneDocScan) di halaman Fitur: kertas dipindai di kiri, baris hasil di
// kanan. CSS berdiri sendiri (prefix `cvs-`) agar landing dan aplikasi bisa berubah terpisah.
// Selama menunggu, hasil asli belum ada: nilai tiap baris berupa placeholder berkilau (bukan
// data contoh), dan tidak ada persentase palsu untuk tahap ekstraksi.

export type CvScanStep = { at: number; text: string };

export const CV_SCAN_STEPS: CvScanStep[] = [
  { at: 0, text: "Membaca PDF…" },
  { at: 5, text: "Mengenali bagian CV…" },
  { at: 12, text: "Mengekstrak keterampilan, pengalaman, dan pendidikan…" },
  { at: 22, text: "Menyusun hasil…" },
  { at: 50, text: "Masih memproses, CV yang panjang bisa butuh waktu lebih lama…" },
];

const FIELDS = ["Pendidikan", "Pengalaman", "Keterampilan", "Bahasa"];
const VALUE_WIDTHS = [150, 118, 92, 128];
const LINE_WIDTHS = [55, 92, 81, 70, 88, 64, 77, 59, 84];

const delay = (seconds: number) => ({ animationDelay: `${seconds}s` }) as CSSProperties;

type Props = {
  /** Nama file yang sedang diproses, ditampilkan di bawah kertas. */
  fileName?: string;
  /** Jika diisi, komponen menampilkan tahap unggah dengan persentase nyata dari XHR. */
  uploadPercent?: number | null;
  /** Langkah status berdasarkan detik sejak ekstraksi dimulai. */
  steps?: CvScanStep[];
  /** Petunjuk durasi di bawah status. */
  hint?: string;
};

export function CvScanAnimation({
  fileName,
  uploadPercent = null,
  steps = CV_SCAN_STEPS,
  hint = "Biasanya 10–40 detik. Jangan tutup halaman ini.",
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

  const stepIndex = steps.reduce((found, step, index) => (elapsed >= step.at ? index : found), 0);
  const statusText = uploading
    ? `Mengunggah PDF… ${uploadPercent}%`
    : (steps[stepIndex]?.text ?? "Memproses…");

  return (
    <div className={`cvs${uploading ? " is-uploading" : ""}`}>
      <div className="cvs-doc">
        <div className="cvs-paper-wrap" aria-hidden="true">
          <div className="cvs-paper">
            <span className="cvs-paper-title" />
            {LINE_WIDTHS.map((width, i) => (
              <span key={i} className="cvs-line" style={{ width: `${width}%` }} />
            ))}
            <span className="cvs-laser" />
          </div>
          <p className="cvs-filename" title={fileName}>
            <span className="cvs-pdf">PDF</span>
            {fileName || "CV.pdf"}
          </p>
        </div>

        <div className="cvs-fields">
          <p className="cvs-label">Hasil ekstraksi</p>
          {FIELDS.map((label, i) => (
            <div key={label} className="cvs-field" style={delay(0.5 + i * 0.35)}>
              <span>{label}</span>
              <i
                className="cvs-value"
                style={{ width: VALUE_WIDTHS[i], ...delay(i * 0.25) }}
                aria-hidden="true"
              />
            </div>
          ))}
          <div className="cvs-status-row" style={delay(2)}>
            <p className="cvs-status" role="status" aria-live="polite">
              <span className="cvs-spinner" aria-hidden="true" />
              {statusText}
            </p>
          </div>
          {uploading && (
            <div className="cvs-upload-track" aria-hidden="true">
              <div className="cvs-upload-bar" style={{ width: `${uploadPercent}%` }} />
            </div>
          )}
          <p className="cvs-hint">{hint}</p>
        </div>
      </div>
    </div>
  );
}
