"use client";

import { useEffect, useState } from "react";
import { errorText, listJobReports, setReportResolved, type JobReport } from "@/lib/jobs";

function formatTime(value: string) {
  // SQLite menyimpan waktu UTC tanpa zona; tanpa "Z" browser akan menganggapnya waktu lokal.
  const iso = /[zZ]|[+-]\d\d:?\d\d$/.test(value) ? value : `${value.replace(" ", "T")}Z`;
  return new Date(iso).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function excerpt(text: string) {
  return text.length > 140 ? `${text.slice(0, 140)}…` : text;
}

export function ReportsPanel({ token }: { token: string }) {
  const [resolved, setResolved] = useState(false);
  const [reports, setReports] = useState<JobReport[] | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    listJobReports(token, resolved)
      .then((items) => {
        if (!active) return;
        setReports(items);
        setError("");
      })
      .catch((caught) => active && setError(errorText(caught)));
    return () => {
      active = false;
    };
  }, [token, resolved]);

  async function toggle(report: JobReport) {
    setPending(report.job_id);
    setError("");
    try {
      await setReportResolved(token, report.job_id, !report.resolved);
      // Laporan pindah ke daftar lain, jadi dikeluarkan dari tampilan sekarang.
      setReports((current) => current?.filter((item) => item.job_id !== report.job_id) ?? null);
    } catch (caught) {
      setError(errorText(caught));
    } finally {
      setPending(null);
    }
  }

  return (
    <section className="admin-card">
      <div className="admin-toolbar">
        <div>
          <h2>Laporan lowongan</h2>
          <p className="admin-muted">
            Lowongan di My Jobs pengguna yang dilaporkan bermasalah (tautan mati, isi berubah,
            dan sebagainya). Tandai selesai setelah ditinjau; setiap perubahan tercatat di audit
            log.
          </p>
        </div>
      </div>

      <div className="admin-filters">
        <div className="admin-segment" role="group" aria-label="Filter status laporan">
          <button
            type="button"
            aria-pressed={!resolved}
            onClick={() => {
              setResolved(false);
              setReports(null);
            }}
          >
            Belum ditinjau
          </button>
          <button
            type="button"
            aria-pressed={resolved}
            onClick={() => {
              setResolved(true);
              setReports(null);
            }}
          >
            Selesai
          </button>
        </div>
      </div>

      {error ? <p className="login-message error admin-error">{error}</p> : null}
      {reports === null && !error ? (
        <p className="admin-muted admin-empty">Memuat laporan…</p>
      ) : null}
      {reports && reports.length === 0 ? (
        <p className="admin-muted admin-empty">
          {resolved ? "Belum ada laporan yang selesai ditinjau." : "Tidak ada laporan baru."}
        </p>
      ) : null}

      {reports && reports.length > 0 ? (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Dilaporkan (WIB)</th>
                <th>Pelapor</th>
                <th>Lowongan</th>
                <th>Alasan</th>
                <th>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {reports.map((report) => (
                <tr key={report.job_id}>
                  <td className="admin-nowrap">{formatTime(report.created_at)}</td>
                  <td>
                    <strong>{report.reporter_name || "Tanpa nama"}</strong>
                    <div className="admin-muted">{report.reporter_email}</div>
                  </td>
                  <td>
                    <strong>{report.title}</strong>
                    <div className="admin-muted">
                      {report.catalog_id ? "Dari katalog Tempa" : "Ditambahkan pengguna"}
                    </div>
                    <div className="admin-muted">{excerpt(report.description)}</div>
                    {report.source_url ? (
                      <a href={report.source_url} target="_blank" rel="noopener noreferrer">
                        Buka sumber ↗
                      </a>
                    ) : null}
                  </td>
                  <td className="admin-audit-detail">{report.reason}</td>
                  <td className="admin-nowrap">
                    <button
                      type="button"
                      className="admin-ghost-button"
                      disabled={pending === report.job_id}
                      onClick={() => toggle(report)}
                    >
                      {pending === report.job_id
                        ? "Menyimpan…"
                        : report.resolved
                          ? "Buka lagi"
                          : "Tandai selesai"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}
