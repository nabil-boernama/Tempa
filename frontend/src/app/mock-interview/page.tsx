"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  createSession,
  errorText,
  fetchConfirmedCv,
  fetchJobOptions,
  fetchQuestionAudio,
  fetchSession,
  fetchSessions,
  formatWib,
  isComplete,
  submitAnswer,
  submitAudioAnswer,
  cleanupTranscript,
  type JobOption,
  type SessionDetails,
  type SessionSummary,
  type Turn,
} from "@/lib/interview";
import { type LiveTranscriber, startLiveTranscription } from "@/lib/liveSpeech";
import { useSession } from "@/lib/session";
import { AnswerFeedback, AnswerReview, InterviewShell, ReportCardView } from "./_ui/InterviewUI";

const MAX_ANSWER = 5000;
const MAX_DESCRIPTION = 3500;
const RECORD_TYPES = ["audio/webm", "audio/ogg", "audio/mp4"];
// Token Azure Speech berlaku 10 menit; transkrip langsung dihentikan sebelum itu.
const LIVE_LIMIT_MS = 9 * 60 * 1000;

type ConfirmedCv = { id: string; filename: string };

// Kata berhuruf kapital/angka atau singkatan (mis. SQL, Figma, SEO, UI/UX) dari teks lowongan.
function fieldTerms(text: string): string[] {
  const words = text.match(/[\p{L}\p{N}][\p{L}\p{N}+#./-]*/gu) ?? [];
  return [
    ...new Set(words.filter((word) => /[A-Z0-9]/.test(word.slice(1)) || /^[A-Z]/.test(word))),
  ];
}

function SetupStep({
  jobs,
  jobsError,
  cv,
  resumable,
  starting,
  error,
  onStart,
  onResume,
}: {
  jobs: JobOption[] | null;
  jobsError: string;
  cv: ConfirmedCv | null;
  resumable: SessionSummary[];
  starting: boolean;
  error: string;
  onStart: (title: string, description: string, cvId: string | null) => void;
  onResume: (id: string) => void;
}) {
  const [mode, setMode] = useState<"job" | "custom">("job");
  const [jobId, setJobId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [useCv, setUseCv] = useState(true);
  const hasJobs = Boolean(jobs && jobs.length > 0);
  const effectiveMode = hasJobs ? mode : "custom";
  const cvId = cv && useCv ? cv.id : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (effectiveMode === "job") {
      const job = jobs?.find((item) => item.id === jobId);
      if (job) {
        const context = `${job.organization}\n${job.description}`.slice(0, MAX_DESCRIPTION);
        onStart(job.title, context, cvId);
      }
    } else if (title.trim()) {
      onStart(title.trim(), description.trim(), cvId);
    }
  }

  const canSubmit = !starting && (effectiveMode === "job" ? Boolean(jobId) : Boolean(title.trim()));

  return (
    <div className="iv-setup">
      <article className="iv-card">
        <h2>Siapkan Sesi Gladi</h2>
        <p className="iv-muted">
          AI menyusun 8 pertanyaan teknis dan situasional berdasarkan posisi, deskripsi lowongan,
          dan CV yang sudah kamu konfirmasi. Jawab berurutan dengan mengetik atau merekam suara;
          report card muncul setelah 8 pertanyaan terjawab.
        </p>

        <form className="iv-form" onSubmit={handleSubmit}>
          {hasJobs && (
            <div className="iv-toggle" role="radiogroup" aria-label="Sumber posisi">
              <button
                type="button"
                role="radio"
                aria-checked={effectiveMode === "job"}
                className={effectiveMode === "job" ? "active" : ""}
                onClick={() => setMode("job")}
              >
                Pilih lowongan
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={effectiveMode === "custom"}
                className={effectiveMode === "custom" ? "active" : ""}
                onClick={() => setMode("custom")}
              >
                Ketik posisi
              </button>
            </div>
          )}

          {effectiveMode === "job" ? (
            <div className="iv-field">
              <label htmlFor="iv-job">Lowongan kurasi</label>
              <select id="iv-job" value={jobId} onChange={(event) => setJobId(event.target.value)}>
                <option value="">Pilih lowongan…</option>
                {jobs?.map((job) => (
                  <option key={job.id} value={job.id}>
                    {job.title} · {job.organization}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <>
              <div className="iv-field">
                <label htmlFor="iv-title">Posisi yang dituju</label>
                <input
                  id="iv-title"
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="Contoh: Backend Engineer Intern"
                  maxLength={200}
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
            </>
          )}

          {cv ? (
            <label className="iv-check">
              <input
                type="checkbox"
                checked={useCv}
                onChange={(event) => setUseCv(event.target.checked)}
              />
              Gunakan CV terkonfirmasi ({cv.filename}) sebagai konteks
            </label>
          ) : (
            <p className="iv-muted">
              Belum ada CV terkonfirmasi. <Link href="/my-cv">Unggah dan konfirmasi CV</Link> agar
              pertanyaan lebih personal.
            </p>
          )}

          {jobs === null && !jobsError && <p className="iv-muted">Memuat daftar lowongan…</p>}
          {jobsError && <p className="iv-muted">{jobsError} Kamu tetap bisa mengetik posisi.</p>}

          {error && (
            <p className="iv-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="iv-primary" disabled={!canSubmit}>
            {starting ? "Menyusun pertanyaan… (±20 detik)" : "Mulai Gladi"}
          </button>
        </form>
      </article>

      {resumable.length > 0 && (
        <article className="iv-card">
          <h2>Lanjutkan Sesi</h2>
          <ul className="iv-resume-list">
            {resumable.map((item) => (
              <li key={item.id}>
                <div>
                  <strong>{item.job_title}</strong>
                  <span className="iv-muted">
                    {item.answered}/{item.total_questions} dijawab · {formatWib(item.created_at)}
                  </span>
                </div>
                <button
                  type="button"
                  className="iv-secondary"
                  onClick={() => onResume(item.id)}
                  disabled={starting}
                >
                  Lanjutkan
                </button>
              </li>
            ))}
          </ul>
        </article>
      )}
    </div>
  );
}

export default function MockInterviewPage() {
  const auth = useSession();
  const token = auth?.token ?? null;

  const [jobs, setJobs] = useState<JobOption[] | null>(null);
  const [jobsError, setJobsError] = useState("");
  const [cv, setCv] = useState<ConfirmedCv | null>(null);
  const [resumable, setResumable] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [setupError, setSetupError] = useState("");

  const [session, setSession] = useState<SessionDetails | null>(null);
  // Jawaban yang baru dinilai; ditampilkan sebelum lanjut ke pertanyaan berikutnya.
  const [feedback, setFeedback] = useState<Turn | null>(null);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [recording, setRecording] = useState(false);
  const [cleaning, setCleaning] = useState(false);
  // "live": teks muncul saat bicara; "record": cadangan rekam lalu kirim.
  const [recordMode, setRecordMode] = useState<"live" | "record">("live");
  const [voiceMessage, setVoiceMessage] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const liveRef = useRef<LiveTranscriber | null>(null);
  // Teks yang sudah ada di kotak jawaban sebelum rekaman dimulai.
  const liveBaseRef = useRef("");
  const liveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const onRequestedSession = useEffectEvent((detail: SessionDetails) => openSession(detail));

  useEffect(() => {
    if (!token) return;
    let active = true;
    fetchJobOptions()
      .then((list) => active && setJobs(list))
      .catch((err) => {
        if (!active) return;
        setJobs([]);
        setJobsError(errorText(err, "Daftar lowongan gagal dimuat."));
      });
    fetchConfirmedCv(token)
      .then((found) => active && setCv(found))
      .catch(() => active && setCv(null));

    // Tautan "Lanjutkan" dari riwayat membuka /mock-interview?session=<id>.
    const requested = new URLSearchParams(window.location.search).get("session");
    Promise.all([
      fetchSessions(token),
      requested ? fetchSession(token, requested) : Promise.resolve(null),
    ])
      .then(([history, detail]) => {
        if (!active) return;
        setResumable(history.filter((item) => !isComplete(item)).slice(0, 5));
        if (detail) onRequestedSession(detail);
      })
      .catch((err) => active && setSetupError(errorText(err, "Riwayat sesi gagal dimuat.")))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [token]);

  useEffect(
    () => () => {
      void liveRef.current?.stop();
      if (liveTimerRef.current) clearTimeout(liveTimerRef.current);
      streamRef.current?.getTracks().forEach((track) => track.stop());
      audioRef.current?.pause();
    },
    [],
  );

  function resetTurn() {
    audioRef.current?.pause();
    setSpeaking(false);
    setDraft("");
    setError("");
    setVoiceMessage("");
  }

  function openSession(detail: SessionDetails) {
    resetTurn();
    setFeedback(null);
    setSession(detail);
  }

  function leaveSession() {
    resetTurn();
    setFeedback(null);
    setSession(null);
    window.history.replaceState(null, "", "/mock-interview");
  }

  async function handleStart(title: string, description: string, cvId: string | null) {
    if (!token) return;
    setStarting(true);
    setSetupError("");
    try {
      const created = await createSession(token, {
        job_title: title,
        job_description: description,
        cv_id: cvId,
      });
      openSession(created);
      setResumable((list) => [created, ...list].slice(0, 5));
    } catch (err) {
      setSetupError(errorText(err, "Sesi gagal dibuat."));
    } finally {
      setStarting(false);
    }
  }

  async function handleResume(id: string) {
    if (!token) return;
    setStarting(true);
    setSetupError("");
    try {
      openSession(await fetchSession(token, id));
    } catch (err) {
      setSetupError(errorText(err, "Sesi gagal dimuat."));
    } finally {
      setStarting(false);
    }
  }

  function applyAnswer(updated: SessionDetails, number: number) {
    resetTurn();
    setSession(updated);
    setFeedback(updated.answers.find((turn) => turn.number === number) ?? null);
    setResumable((list) =>
      isComplete(updated)
        ? list.filter((item) => item.id !== updated.id)
        : list.map((item) => (item.id === updated.id ? updated : item)),
    );
  }

  async function handleSubmit() {
    const question = session?.next_question;
    if (!token || !session || !question || !draft.trim()) return;
    setSubmitting(true);
    setError("");
    try {
      applyAnswer(
        await submitAnswer(token, session.id, question.number, draft.trim()),
        question.number,
      );
    } catch (err) {
      setError(errorText(err, "Jawaban gagal dinilai."));
    } finally {
      setSubmitting(false);
    }
  }

  async function sendRecording(audio: Blob) {
    const question = session?.next_question;
    if (!token || !session || !question) return;
    setSubmitting(true);
    setError("");
    setVoiceMessage("Mentranskrip dan menilai jawaban suara…");
    try {
      applyAnswer(
        await submitAudioAnswer(token, session.id, question.number, audio),
        question.number,
      );
    } catch (err) {
      setVoiceMessage("");
      setError(errorText(err, "Jawaban suara gagal diproses. Silakan ketik jawabanmu."));
    } finally {
      setSubmitting(false);
    }
  }

  async function startRecording() {
    setVoiceMessage("");
    setError("");
    if (!token || !navigator.mediaDevices?.getUserMedia) {
      setError("Browser ini tidak mendukung perekaman. Silakan ketik jawabanmu.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setError("Izin mikrofon ditolak atau mikrofon tidak tersedia. Silakan ketik jawabanmu.");
      return;
    }
    streamRef.current = stream;

    const base = draft.trim() ? `${draft.trim()} ` : "";
    liveBaseRef.current = base;
    try {
      liveRef.current = await startLiveTranscription(
        token,
        stream,
        {
          onText: (text) => setDraft(base + text),
          onError: () =>
            void stopLive(
              "Transkrip langsung terputus. Teks yang sudah tertangkap tetap ada; rekam lagi atau ketik untuk melanjutkan.",
            ),
        },
        // Istilah dari posisi dan pertanyaan ini dibantu dikenali, untuk lowongan apa pun.
        fieldTerms(`${session?.job_title ?? ""} ${session?.next_question?.text ?? ""}`),
      );
      setRecordMode("live");
      setRecording(true);
      setVoiceMessage("Mendengarkan… teks muncul langsung saat kamu bicara.");
      liveTimerRef.current = setTimeout(
        () =>
          void stopLive("Rekaman dihentikan otomatis setelah 9 menit. Periksa teksnya lalu kirim."),
        LIVE_LIMIT_MS,
      );
      return;
    } catch {
      liveRef.current = null;
    }

    // Cadangan: transkrip langsung tidak tersedia, rekam lalu kirim seperti biasa.
    if (typeof MediaRecorder === "undefined") {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setError("Browser ini tidak mendukung perekaman. Silakan ketik jawabanmu.");
      return;
    }
    const mimeType = RECORD_TYPES.find((type) => MediaRecorder.isTypeSupported(type));
    const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunks.push(event.data);
    };
    recorder.onstop = () => {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      void sendRecording(new Blob(chunks, { type: recorder.mimeType }));
    };
    recorderRef.current = recorder;
    recorder.start();
    setRecordMode("record");
    setRecording(true);
    setVoiceMessage(
      "Transkrip langsung tidak tersedia; jawaban direkam lalu ditranskrip setelah dihentikan.",
    );
  }

  async function stopLive(message: string) {
    const live = liveRef.current;
    if (!live) return;
    liveRef.current = null;
    if (liveTimerRef.current) clearTimeout(liveTimerRef.current);
    liveTimerRef.current = null;
    setRecording(false);
    const spoken = await live.stop();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;

    const base = liveBaseRef.current;
    const question = session?.next_question;
    if (!token || !session || !question || !spoken.trim()) {
      setVoiceMessage(message);
      return;
    }
    setDraft(base + spoken);
    setCleaning(true);
    setVoiceMessage("Merapikan transkrip (istilah yang salah dengar)…");
    try {
      const cleaned = await cleanupTranscript(token, session.id, question.number, spoken);
      setDraft(base + cleaned);
      setVoiceMessage(
        cleaned === spoken
          ? message
          : "Transkrip sudah dirapikan AI: istilah yang salah dengar diperbaiki, isi jawaban tidak diubah. Periksa lalu klik Kirim jawaban.",
      );
    } catch {
      setVoiceMessage(message);
    } finally {
      setCleaning(false);
    }
  }

  function stopRecording() {
    if (liveRef.current) {
      void stopLive("Transkrip selesai. Periksa atau perbaiki teksnya, lalu klik Kirim jawaban.");
      return;
    }
    recorderRef.current?.stop();
    recorderRef.current = null;
    setRecording(false);
  }

  async function speakQuestion(number: number) {
    if (!token || !session) return;
    if (speaking) {
      audioRef.current?.pause();
      setSpeaking(false);
      return;
    }
    setVoiceMessage("");
    setSpeaking(true);
    try {
      const url = URL.createObjectURL(await fetchQuestionAudio(token, session.id, number));
      const audio = new Audio(url);
      audioRef.current = audio;
      const done = () => {
        URL.revokeObjectURL(url);
        setSpeaking(false);
      };
      audio.onended = done;
      audio.onpause = done;
      await audio.play();
    } catch (err) {
      setSpeaking(false);
      setVoiceMessage(errorText(err, "Pertanyaan gagal dibacakan."));
    }
  }

  if (!auth) return null;

  const shell = (children: ReactNode) => (
    <InterviewShell
      active="Mock Interview"
      title="Mock Interview"
      subtitle="Latih wawancara untuk posisi incaranmu dan dapatkan feedback terstruktur."
    >
      {children}
    </InterviewShell>
  );

  if (!session) {
    return shell(
      loading ? (
        <p className="iv-muted">Memuat…</p>
      ) : (
        <SetupStep
          jobs={jobs}
          jobsError={jobsError}
          cv={cv}
          resumable={resumable}
          starting={starting}
          error={setupError}
          onStart={handleStart}
          onResume={handleResume}
        />
      ),
    );
  }

  const total = session.total_questions;
  const complete = isComplete(session);

  if (complete && session.report_card && !feedback) {
    return shell(
      <div className="iv-stack">
        <div className="iv-session-head">
          <div>
            <span className="iv-eyebrow">Sesi selesai</span>
            <h2>{session.job_title}</h2>
          </div>
          <div className="iv-actions">
            <button type="button" className="iv-secondary" onClick={leaveSession}>
              Mulai sesi baru
            </button>
            <Link href="/interview-history" className="iv-primary">
              Lihat riwayat
            </Link>
          </div>
        </div>
        <ReportCardView report={session.report_card} answers={session.answers} />
        <AnswerReview answers={session.answers} />
      </div>,
    );
  }

  const question = session.next_question;
  const current = feedback ?? question;
  const busy = submitting || recording || cleaning;

  return shell(
    <div className="iv-stack">
      <div className="iv-session-head">
        <div>
          <span className="iv-eyebrow">Sesi gladi</span>
          <h2>{session.job_title}</h2>
        </div>
        <button type="button" className="iv-secondary" onClick={leaveSession} disabled={busy}>
          Simpan & keluar
        </button>
      </div>

      <nav className="iv-progress" aria-label="Progres pertanyaan">
        <div className="iv-progress-text">
          Pertanyaan {current?.number ?? total}/{total} · {session.answered} dijawab
        </div>
        <ol>
          {Array.from({ length: total }, (_, i) => i + 1).map((number) => (
            <li key={number}>
              <span
                className={[
                  "iv-step",
                  number === current?.number ? "current" : "",
                  number <= session.answered ? "answered" : "",
                ].join(" ")}
                aria-label={`Pertanyaan ${number}${number <= session.answered ? ", sudah dijawab" : ""}`}
                aria-current={number === current?.number ? "step" : undefined}
              >
                {number}
              </span>
            </li>
          ))}
        </ol>
      </nav>

      {feedback ? (
        <article className="iv-card iv-question">
          <div className="iv-question-meta">
            <span className="iv-chip">Feedback pertanyaan {feedback.number}</span>
          </div>
          <h3>{feedback.text}</h3>
          <div className="iv-answer">
            <h4>Jawabanmu</h4>
            <p className="iv-transcript">{feedback.transcript}</p>
            <AnswerFeedback evaluation={feedback.evaluation} />
            <div className="iv-actions">
              <button type="button" className="iv-primary" onClick={() => setFeedback(null)}>
                {complete ? "Lihat report card" : "Pertanyaan berikutnya"}
              </button>
            </div>
          </div>
        </article>
      ) : (
        question && (
          <article className="iv-card iv-question">
            <div className="iv-question-meta">
              <span className="iv-chip">Pertanyaan {question.number}</span>
              <button
                type="button"
                className="iv-link-button"
                onClick={() => speakQuestion(question.number)}
              >
                {speaking ? "Hentikan" : "Dengarkan pertanyaan"}
              </button>
            </div>
            <h3>{question.text}</h3>

            <div className="iv-answer">
              <label htmlFor="iv-answer" className="iv-sr-only">
                Jawabanmu
              </label>
              <textarea
                id="iv-answer"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="Ketik jawabanmu di sini."
                maxLength={MAX_ANSWER}
                rows={8}
                disabled={busy}
              />
              <div className="iv-answer-tools">
                <button
                  type="button"
                  className={`iv-record${recording ? " recording" : ""}`}
                  onClick={recording ? stopRecording : startRecording}
                  disabled={submitting || cleaning}
                >
                  <span aria-hidden="true" className="iv-record-dot" />
                  {recording
                    ? recordMode === "live"
                      ? "Berhenti merekam"
                      : "Berhenti & kirim rekaman"
                    : "Jawab dengan suara"}
                </button>
                <span className="iv-muted">
                  {draft.length}/{MAX_ANSWER}
                </span>
              </div>
              <p className="iv-muted iv-hint">
                Saat menjawab dengan suara, teks muncul langsung di kotak jawaban. Setelah berhenti,
                periksa teksnya lalu klik Kirim jawaban.
              </p>
              {voiceMessage && (
                <p className="iv-note" role="status">
                  {voiceMessage}
                </p>
              )}
              {error && (
                <p className="iv-error" role="alert">
                  {error}
                </p>
              )}
              <div className="iv-actions">
                <button
                  type="button"
                  className="iv-primary"
                  onClick={handleSubmit}
                  disabled={!draft.trim() || busy}
                >
                  {submitting ? "Menilai jawaban…" : "Kirim jawaban"}
                </button>
              </div>
            </div>
          </article>
        )
      )}
    </div>,
  );
}
