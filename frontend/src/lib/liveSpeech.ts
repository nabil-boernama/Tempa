import { apiFetch } from "./api";

// Transkripsi streaming di browser dengan Azure Speech SDK (bahasa id-ID).
// Browser hanya menerima token sementara (10 menit) dari backend, tidak pernah kunci resource.

type SpeechToken = { token: string; region: string };

export type LiveTranscriber = {
  /** Menghentikan pengenalan dan mengembalikan teks final. */
  stop: () => Promise<string>;
};

type Handlers = {
  /** Teks sejauh ini: kalimat final + kalimat yang sedang diucapkan. */
  onText: (text: string) => void;
  /** Koneksi atau pengenalan terputus di tengah jalan. */
  onError: () => void;
};

export function fetchSpeechToken(token: string) {
  return apiFetch<SpeechToken>(
    "/api/speech/token",
    { method: "POST", headers: { Authorization: `Bearer ${token}` } },
    { 503: "Transkrip langsung belum aktif di server ini." },
  );
}

const TECH_TERMS = [
  "SQL",
  "query",
  "JOIN",
  "LEFT JOIN",
  "WHERE",
  "GROUP BY",
  "COALESCE",
  "ROW_NUMBER",
  "duplikat",
  "dataset",
  "data cleaning",
  "Python",
  "pandas",
  "Excel",
  "pivot table",
  "dashboard",
  "Looker Studio",
  "Tableau",
  "Power BI",
  "insight",
  "survei",
  "API",
  "REST API",
  "FastAPI",
  "PostgreSQL",
  "Docker",
  "Git",
  "GitHub",
  "React",
  "JavaScript",
  "TypeScript",
  "Figma",
  "UI/UX",
  "machine learning",
  "deploy",
];

export async function startLiveTranscription(
  authToken: string,
  stream: MediaStream,
  { onText, onError }: Handlers,
  extraTerms: string[] = [],
): Promise<LiveTranscriber> {
  const [{ token, region }, sdk] = await Promise.all([
    fetchSpeechToken(authToken),
    import("microsoft-cognitiveservices-speech-sdk"),
  ]);
  const config = sdk.SpeechConfig.fromAuthorizationToken(token, region);
  config.speechRecognitionLanguage = "id-ID";
  // Jeda wajar saat berpikir tidak langsung memotong kalimat.
  config.setProperty(sdk.PropertyId.Speech_SegmentationSilenceTimeoutMs, "1200");
  const recognizer = new sdk.SpeechRecognizer(config, sdk.AudioConfig.fromStreamInput(stream));
  // Istilah teknis yang sering salah dengar dalam ucapan berbahasa Indonesia.
  sdk.PhraseListGrammar.fromRecognizer(recognizer).addPhrases([...TECH_TERMS, ...extraTerms]);

  const finals: string[] = [];
  const finalText = () => finals.join(" ");
  let closed = false;

  recognizer.recognizing = (_sender, event) => {
    onText([finalText(), event.result.text].filter(Boolean).join(" "));
  };
  recognizer.recognized = (_sender, event) => {
    if (event.result.reason === sdk.ResultReason.RecognizedSpeech && event.result.text.trim()) {
      finals.push(event.result.text.trim());
    }
    onText(finalText());
  };
  recognizer.canceled = (_sender, event) => {
    if (!closed && event.reason === sdk.CancellationReason.Error) onError();
  };

  await new Promise<void>((resolve, reject) =>
    recognizer.startContinuousRecognitionAsync(resolve, (message) => {
      recognizer.close();
      reject(new Error(message));
    }),
  );

  return {
    stop: () =>
      new Promise<string>((resolve) => {
        const finish = () => {
          if (!closed) {
            closed = true;
            recognizer.close();
          }
          resolve(finalText());
        };
        if (closed) return finish();
        recognizer.stopContinuousRecognitionAsync(finish, finish);
      }),
  };
}
