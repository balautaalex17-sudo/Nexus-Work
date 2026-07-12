import "server-only";

// Speech-to-text for candidate answers via Azure AI Speech (free F0 tier).
// Same TranscribeParams shape as the former ElevenLabs Scribe client; returns
// the recognized text.
//
// Uses Azure **Fast Transcription** (`/speechtotext/transcriptions:transcribe`,
// on the `<region>.api.cognitive.microsoft.com` host), NOT the short-audio
// `/conversation/cognitiveservices/v1` endpoint. This is the KTD4 fix: the
// browser's MediaRecorder produces `audio/webm; codecs=opus`, and the
// short-audio endpoint CANNOT decode a WebM container — it returns HTTP 200
// `{"RecognitionStatus":"Success","DisplayText":""}` (empty text, no error), so
// the candidate was never actually heard. Fast Transcription auto-detects the
// container and transcribes WebM/Opus correctly, with no client change and the
// same AZURE_SPEECH_KEY/region. Verified end-to-end against real recordings.

const MAX_RETRIES = 3;

// GA api-version for the Fast Transcription endpoint.
const FAST_TRANSCRIPTION_API_VERSION =
  process.env.AZURE_STT_API_VERSION ?? "2024-11-15";

export class SttError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "SttError";
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

interface TranscribeParams {
  audio: ArrayBuffer | Blob | Uint8Array;
  // The recorded MIME from the browser (MediaRecorder default is webm/opus).
  mimeType?: string;
  // BCP-47 recognition locale (e.g. "es-ES" for DELE). Defaults to the env /
  // "en-GB" so English exams are unchanged; non-English exams MUST pass their
  // locale or Spanish speech is recognized by the English model (garbage).
  language?: string;
  signal?: AbortSignal;
}

interface AzureFastTranscriptionResponse {
  durationMilliseconds?: number;
  combinedPhrases?: Array<{ text?: string }>;
}

// A filename extension for the multipart field. Azure detects the real format
// from the container bytes, so this is cosmetic — just derive it from the MIME
// subtype (e.g. "audio/webm;codecs=opus" → "webm").
function extForMime(mimeType: string): string {
  const subtype = mimeType.split(";")[0]?.split("/")[1]?.trim() ?? "webm";
  return subtype || "webm";
}

/**
 * Normalise any audio input to a Blob backed by a fresh ArrayBuffer. A bare
 * Uint8Array is not assignable to fetch's BodyInit under strict TS (the
 * SharedArrayBuffer-backed `ArrayBufferLike` mismatch); a Blob from a fresh copy
 * sidesteps it. The Content-Type is set via the request header, not the Blob.
 */
async function toBlob(
  audio: ArrayBuffer | Blob | Uint8Array,
  mimeType: string,
): Promise<Blob> {
  if (audio instanceof Blob) return audio;
  const src = audio instanceof Uint8Array ? audio : new Uint8Array(audio);
  const copy = new Uint8Array(src.byteLength);
  copy.set(src);
  return new Blob([copy], { type: mimeType });
}

/**
 * Transcribe a single recorded answer to text via Azure Fast Transcription.
 * Retries on 429/5xx with backoff (same posture as the Azure TTS client).
 * Returns the recognized text, or an empty string when Azure recognizes no
 * speech.
 */
export async function transcribeSpeech({
  audio,
  mimeType = "audio/webm",
  language,
  signal,
}: TranscribeParams): Promise<string> {
  const apiKey = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!apiKey || !region) {
    throw new SttError("AZURE_SPEECH_KEY and AZURE_SPEECH_REGION must be configured.");
  }
  const lang = language ?? process.env.AZURE_STT_LANG ?? "en-GB";
  const url =
    `https://${region}.api.cognitive.microsoft.com/speechtotext/transcriptions:transcribe` +
    `?api-version=${encodeURIComponent(FAST_TRANSCRIPTION_API_VERSION)}`;

  const blob = await toBlob(audio, mimeType);
  let lastError: SttError = new SttError("Azure transcription failed.");

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    // Multipart body: the audio file + a JSON `definition` naming the locale.
    // Do NOT set Content-Type manually — fetch sets the multipart boundary.
    const form = new FormData();
    form.append("audio", blob, `answer.${extForMime(mimeType)}`);
    form.append("definition", JSON.stringify({ locales: [lang] }));

    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": apiKey,
        Accept: "application/json",
      },
      body: form,
      signal: signal ?? AbortSignal.timeout(30000),
    });

    if (response.ok) {
      const data = (await response.json()) as AzureFastTranscriptionResponse;
      // combinedPhrases holds the full recognized text per locale; empty when
      // Azure heard no speech → empty string so the examiner loop continues.
      return (data.combinedPhrases ?? [])
        .map((p) => p.text ?? "")
        .join(" ")
        .trim();
    }

    const errorBody = await response.text();
    lastError = new SttError(
      `Azure STT ${response.status}: ${errorBody.slice(0, 500)}`,
      response.status,
    );

    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) {
      throw lastError;
    }
    const retryAfter = Number(response.headers.get("retry-after"));
    const backoff =
      Number.isFinite(retryAfter) && retryAfter > 0
        ? retryAfter * 1000
        : 600 * 2 ** attempt + Math.floor(Math.random() * 300);
    await sleep(backoff);
  }

  throw lastError;
}
