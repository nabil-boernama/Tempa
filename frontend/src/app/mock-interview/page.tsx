"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import {
  cleanupTranscript,
  createSession,
  errorText,
  fetchConfirmedCv,
  fetchQuestionAudio,
  fetchSession,
  fetchSessions,
  isComplete,
  submitAnswer,
  transcribeRecording,
  type SessionDetails,
} from "@/lib/interview";
import { listJobs, listMyJobs, type CuratedJob, type PersonalJob } from "@/lib/jobs";
import { type LiveTranscriber, startLiveTranscription } from "@/lib/liveSpeech";
import { useSession } from "@/lib/session";
import {
  CheckItem,
  FocusShell,
  MicrophoneIcon,
  QuestionProgress,
  ResultView,
  VoiceBars,
  formatClock,
  useElapsed,
} from "./_ui/FocusUI";
import { Icon, InterviewShell } from "./_ui/InterviewUI";
import { JobPicker, type Prepared } from "./_ui/JobPicker";

const MAX_ANSWER = 5000;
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

type MicState = "idle" | "asking" | "listening" | "heard" | "denied";

const MIC_TEXT: Record<MicState, { status: string; tone: string; help: string }> = {
  idle: {
    status: "Klik mikrofon untuk tes",
    tone: "wait",
    help: "Lalu ucapkan “Halo, saya siap” untuk memastikan mikrofon menangkap suaramu.",
  },
  asking: {
    status: "Meminta izin mikrofon…",
    tone: "wait",
    help: "Izinkan akses mikrofon di browser untuk menjawab dengan suara.",
  },
  listening: {
    status: "Mendengarkan…",
    tone: "wait",
    help: "Ucapkan “Halo, saya siap” untuk memastikan mikrofon menangkap suaramu.",
  },
  heard: {
    status: "Suaramu terdengar jelas",
    tone: "ok",
    help: "Ucapkan “Halo, saya siap” untuk memastikan mikrofon menangkap suaramu.",
  },
  denied: {
    status: "Mikrofon tidak bisa diakses",
    tone: "bad",
    help: "Izinkan mikrofon di browser, atau tetap mulai dan ketik jawabanmu.",
  },
};

export default function MockInterviewPage() {
  const auth = useSession();
  const token = auth?.token ?? null;

  const [catalog, setCatalog] = useState<CuratedJob[] | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [personal, setPersonal] = useState<PersonalJob[] | null>(null);
  const [personalError, setPersonalError] = useState("");
  const [cv, setCv] = useState<ConfirmedCv | null>(null);
  const [unfinished, setUnfinished] = useState(0);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [setupError, setSetupError] = useState("");

  // 16A: posisi yang dipilih, sebelum sesi dibuat.
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [micState, setMicState] = useState<MicState>("idle");
  const [micStream, setMicStream] = useState<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);

  const [session, setSession] = useState<SessionDetails | null>(null);
  const [draft, setDraft] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [recording, setRecording] = useState(false);
  const [recordStream, setRecordStream] = useState<MediaStream | null>(null);
  const [cleaning, setCleaning] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const liveRef = useRef<LiveTranscriber | null>(null);
  // Teks yang sudah ada di kotak jawaban sebelum rekaman dimulai.
  const liveBaseRef = useRef("");
  const liveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [recordStartedAt, setRecordStartedAt] = useState<number | null>(null);
  const elapsed = useElapsed(recording ? recordStartedAt : null);

  const onRequestedSession = useEffectEvent((detail: SessionDetails) => openSession(detail));

  useEffect(() => {
    if (!token) return;
    let active = true;
    listJobs()
      .then((list) => active && setCatalog(list))
      .catch((err) => active && setCatalogError(errorText(err, "Daftar lowongan gagal dimuat.")));
    listMyJobs(token)
      .then((list) => active && setPersonal(list))
      .catch((err) => active && setPersonalError(errorText(err, "Lowongan Saya gagal dimuat.")));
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
        setUnfinished(history.filter((item) => !isComplete(item)).length);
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
      if (recorderRef.current) recorderRef.current.onstop = null;
      streamRef.current?.getTracks().forEach((track) => track.stop());
      micStreamRef.current?.getTracks().forEach((track) => track.stop());
      audioRef.current?.pause();
    },
    [],
  );

  // FR-6: pertanyaan dibacakan saat muncul. Bila browser menolak autoplay, tombol
  // "Putar ulang pertanyaan" tetap tersedia.
  const sessionId = session?.id;
  const questionNumber = session?.next_question?.number;
  const autoSpeak = useEffectEvent((number: number) => void speakQuestion(number, true));
  useEffect(() => {
    if (sessionId && questionNumber) autoSpeak(questionNumber);
  }, [sessionId, questionNumber]);

  // ---------- 16A: persiapan dan tes mikrofon ----------

  function stopMicTest() {
    micStreamRef.current?.getTracks().forEach((track) => track.stop());
    micStreamRef.current = null;
    setMicStream(null);
  }

  async function testMic() {
    stopMicTest();
    if (!navigator.mediaDevices?.getUserMedia) {
      setMicState("denied");
      return;
    }
    setMicState("asking");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      micStreamRef.current = stream;
      setMicStream(stream);
      setMicState("listening");
    } catch {
      setMicState("denied");
    }
  }

  function choosePosition(choice: Prepared) {
    setSetupError("");
    setPrepared(choice);
    void testMic();
  }

  function cancelPrepare() {
    stopMicTest();
    setMicState("idle");
    setSetupError("");
    setPrepared(null);
  }

  async function beginSession() {
    if (!token || !prepared) return;
    stopMicTest();
    setStarting(true);
    setSetupError("");
    try {
      const created = await createSession(token, {
        job_title: prepared.title,
        job_description: prepared.description,
        cv_id: prepared.cvId,
        catalog_id: prepared.catalogId,
        personal_job_id: prepared.personalJobId,
      });
      setPrepared(null);
      setMicState("idle");
      openSession(created);
      setUnfinished((count) => count + 1);
    } catch (err) {
      setSetupError(errorText(err, "Sesi gagal dibuat."));
    } finally {
      setStarting(false);
    }
  }

  // ---------- 16B: sesi ----------

  function stopMedia() {
    const live = liveRef.current;
    liveRef.current = null;
    if (live) void live.stop();
    if (liveTimerRef.current) clearTimeout(liveTimerRef.current);
    liveTimerRef.current = null;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder) {
      recorder.onstop = null;
      if (recorder.state !== "inactive") recorder.stop();
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setRecordStream(null);
    setRecording(false);
  }

  function resetTurn() {
    audioRef.current?.pause();
    setSpeaking(false);
    setDraft("");
    setError("");
    setVoiceMessage("");
  }

  function openSession(detail: SessionDetails) {
    resetTurn();
    setSession(detail);
  }

  function leaveSession() {
    stopMedia();
    resetTurn();
    setSession(null);
    window.history.replaceState(null, "", "/mock-interview");
  }

  function endSession() {
    const ok = window.confirm(
      "Akhiri sesi sekarang? Jawaban yang sudah dikirim tetap tersimpan, dan sesi bisa dilanjutkan dari Riwayat Wawancara.",
    );
    if (ok) leaveSession();
  }

  function applyAnswer(updated: SessionDetails, number: number) {
    resetTurn();
    setSession(updated);
    if (!isComplete(updated)) {
      setVoiceMessage(`Jawaban pertanyaan ${number} tersimpan dan sudah dinilai.`);
    }
    if (isComplete(updated)) setUnfinished((count) => Math.max(0, count - 1));
  }

  async function handleSubmit() {
    const question = session?.next_question;
    if (!token || !session || !question || !draft.trim() || recording || cleaning || submitting) {
      return;
    }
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

  async function fillDraftFromRecording(token: string, audio: Blob, base: string) {
    setVoiceMessage("Mentranskrip rekaman…");
    try {
      const spoken = await transcribeRecording(token, audio);
      setDraft((base + spoken).slice(0, MAX_ANSWER));
      setVoiceMessage(
        "Transkrip selesai. Periksa atau perbaiki teksnya, lalu klik Kirim jawaban.",
      );
    } catch (err) {
      setVoiceMessage("");
      setError(errorText(err, "Jawaban suara gagal diproses. Silakan ketik jawabanmu."));
    } finally {
      setCleaning(false);
    }
  }

  // `baseText` dipakai "Ulangi jawaban" supaya rekaman ulang mulai dari teks sebelum rekaman.
  async function startRecording(baseText?: string) {
    setVoiceMessage("");
    setError("");
    audioRef.current?.pause();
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
    setRecordStream(stream);

    const base = baseText ?? (draft.trim() ? `${draft.trim()} ` : "");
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
      setRecording(true);
      setRecordStartedAt(Date.now());
      liveTimerRef.current = setTimeout(
        () =>
          void stopLive("Rekaman dihentikan otomatis setelah 9 menit. Periksa teksnya lalu kirim."),
        LIVE_LIMIT_MS,
      );
      return;
    } catch {
      liveRef.current = null;
    }

    // Cadangan: transkrip rekaman mengisi draf, sama seperti hasil transkripsi langsung.
    if (typeof MediaRecorder === "undefined") {
      stream.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
      setRecordStream(null);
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
      recorderRef.current = null;
      setRecordStream(null);
      setRecording(false);
      setCleaning(true);
      void fillDraftFromRecording(token, new Blob(chunks, { type: recorder.mimeType }), base);
    };
    recorderRef.current = recorder;
    recorder.start();
    setRecording(true);
    setRecordStartedAt(Date.now());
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
    setRecordStream(null);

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
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    setCleaning(true);
    setRecording(false);
    recorder.stop();
  }

  // Buang rekaman yang sedang berjalan dan mulai lagi dari teks sebelum rekaman.
  function retryRecording() {
    const base = liveBaseRef.current;
    stopMedia();
    setDraft(base.trimEnd());
    void startRecording(base);
  }

  async function speakQuestion(number: number, auto = false) {
    if (!token || !session) return;
    if (speaking && !auto) {
      audioRef.current?.pause();
      setSpeaking(false);
      return;
    }
    audioRef.current?.pause();
    if (!auto) setVoiceMessage("");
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
      if (!auto) setVoiceMessage(errorText(err, "Pertanyaan gagal dibacakan."));
    }
  }

  if (!auth) return null;

  // ---------- 16: pilih lowongan ----------

  if (!session && !prepared) {
    return (
      <InterviewShell
        active="Mock Interview"
        role={auth.account.role}
        title="Simulasi Wawancara"
        subtitle="Pilih lowongan dan mulai latihan wawancara dengan 8 pertanyaan."
        actions={
          <Link href="/interview-history" className="my-jobs-add-button">
            <Icon name="history" size={24} />
            Riwayat Wawancara
          </Link>
        }
      >
        {loading ? (
          <p className="iv-muted">Memuat…</p>
        ) : (
          <JobPicker
            catalog={catalog}
            catalogError={catalogError}
            personal={personal}
            personalError={personalError}
            cv={cv}
            unfinished={unfinished}
            starting={starting}
            error={setupError}
            onChoose={choosePosition}
          />
        )}
      </InterviewShell>
    );
  }

  // ---------- 16A: persiapan ----------

  if (!session && prepared) {
    const mic = MIC_TEXT[micState];
    return (
      <FocusShell
        title="Persiapan gladi wawancara"
        actions={
          <Link href="/dashboard" className="ivf-ghost">
            Kembali ke dashboard
          </Link>
        }
      >
        <div className="ivf-prepare">
          <section>
            <span className="ivf-eyebrow">Sebelum mulai</span>
            <h1>Cek dulu, biar sesinya lancar</h1>
            <div className="ivf-role">
              <span className="ivf-role-label">Posisi yang dilatih</span>
              <h2>{[prepared.title, prepared.organization].filter(Boolean).join(" · ")}</h2>
              <p>8 pertanyaan · Bahasa Indonesia</p>
              <p className="ivf-muted">
                {prepared.cvId
                  ? "Pertanyaan disesuaikan dengan lowongan dan CV kamu."
                  : "Pertanyaan disesuaikan dengan lowongan yang kamu pilih."}
              </p>
              <button
                type="button"
                className="ivf-role-change"
                onClick={cancelPrepare}
                disabled={starting}
              >
                Ganti posisi
              </button>
            </div>
            <ul className="ivf-checklist">
              <CheckItem>Koneksi internet stabil</CheckItem>
              <CheckItem>Izin mikrofon diaktifkan</CheckItem>
              <CheckItem>Tempat tenang untuk menjawab</CheckItem>
            </ul>
          </section>

          <section className="ivf-mic-card" aria-label="Tes mikrofon">
            <span className="ivf-role-label">Tes mikrofon</span>
            <button
              type="button"
              className="ivf-mic-button"
              onClick={() => void testMic()}
              disabled={micState === "asking" || starting}
              aria-label="Tes mikrofon lagi"
            >
              <MicrophoneIcon />
            </button>
            <VoiceBars stream={micStream} onVoice={() => setMicState("heard")} />
            <p className={`ivf-mic-status ${mic.tone}`} role="status">
              {mic.status}
            </p>
            <p className="ivf-muted">{mic.help}</p>
            {setupError && (
              <p className="ivf-error" role="alert">
                {setupError}
              </p>
            )}
            <button
              type="button"
              className="ivf-primary ivf-large"
              onClick={beginSession}
              disabled={starting}
            >
              {starting ? "Menyusun pertanyaan… (±20 detik)" : "Mulai gladi sekarang"}
            </button>
          </section>
        </div>
      </FocusShell>
    );
  }

  if (!session) return null;

  // ---------- 16C: hasil ----------

  if (isComplete(session) && session.report_card) {
    return (
      <ResultView session={session} organization={session.organization} onPracticeAgain={leaveSession} />
    );
  }

  // ---------- 16B: sesi rekam ----------

  const question = session.next_question;
  const total = session.total_questions;
  const busy = submitting || recording || cleaning;
  const hasDraft = Boolean(draft.trim());
  const statusLabel = recording
    ? `Merekam jawabanmu · ${formatClock(elapsed)}`
    : cleaning
      ? "Memproses transkrip…"
      : submitting
        ? "Menilai jawaban…"
        : hasDraft
          ? "Jawaban siap dikirim"
          : "Siap merekam jawabanmu";

  return (
    <FocusShell
      title={`Gladi: ${session.job_title}`}
      subtitle={[session.organization, "Sesi latihan"].filter(Boolean).join(" · ")}
      actions={
        <>
          {question && (
            <span className="ivf-counter">
              Pertanyaan {question.number} dari {total}
            </span>
          )}
          <button type="button" className="ivf-ghost" onClick={endSession} disabled={submitting}>
            Akhiri sesi
          </button>
        </>
      }
    >
      <QuestionProgress total={total} answered={session.answered} />
      {question ? (
        <div className="ivf-session">
          <MicrophoneIcon />
          <p className="ivf-interviewer">PEWAWANCARA AI</p>
          <h1 className="ivf-question">{question.text}</h1>
          <button
            type="button"
            className="ivf-ghost"
            onClick={() => void speakQuestion(question.number)}
            disabled={recording}
          >
            {speaking ? "Hentikan suara" : "Putar ulang pertanyaan"}
          </button>

          <div className="ivf-recording">
            <VoiceBars stream={recordStream} />
            <p className={`ivf-recording-label${recording ? " live" : ""}`} role="status">
              {statusLabel}
            </p>
            <div className="ivf-controls">
              {recording ? (
                <>
                  <button type="button" className="ivf-primary" onClick={stopRecording}>
                    Selesai menjawab
                  </button>
                  <button type="button" className="ivf-ghost" onClick={retryRecording}>
                    Ulangi jawaban
                  </button>
                </>
              ) : hasDraft ? (
                <>
                  <button
                    type="button"
                    className="ivf-primary"
                    onClick={handleSubmit}
                    disabled={busy}
                  >
                    {submitting ? "Menilai jawaban…" : "Kirim jawaban"}
                  </button>
                  <button
                    type="button"
                    className="ivf-ghost"
                    onClick={() => void startRecording()}
                    disabled={busy}
                  >
                    Lanjut rekam
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    className="ivf-primary"
                    onClick={() => void startRecording()}
                    disabled={busy}
                  >
                    Jawab dengan suara
                  </button>
                  <button type="button" className="ivf-ghost" disabled>
                    Kirim jawaban
                  </button>
                </>
              )}
            </div>
          </div>

          <p className="ivf-muted ivf-hint">
            Ketik langsung atau jawab dengan suara. Kamu bisa mengedit transkripnya.
          </p>
          <div className="ivf-answer">
            <label htmlFor="ivf-answer">Jawaban / Transkrip</label>
            <textarea
              id="ivf-answer"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder="Ketik jawaban di sini. Saat kamu bicara, transkrip muncul langsung di kotak ini."
              maxLength={MAX_ANSWER}
              rows={4}
              disabled={busy}
            />
            <div className="ivf-answer-count">
              {draft.length}/{MAX_ANSWER}
            </div>
          </div>
          {voiceMessage && (
            <p className="ivf-note" role="status">
              {voiceMessage}
            </p>
          )}
          {error && (
            <p className="ivf-error" role="alert">
              {error}
            </p>
          )}
        </div>
      ) : (
        <div className="ivf-session">
          <p className="ivf-muted">Semua pertanyaan sudah dijawab. Memuat hasil…</p>
        </div>
      )}
    </FocusShell>
  );
}
