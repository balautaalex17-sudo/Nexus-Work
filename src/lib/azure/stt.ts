import "server-only";

// Speech-to-text for candidate answers via Azure AI Speech (free F0 tier).
// Drop-in replacement for the former ElevenLabs Scribe client: same
// TranscribeParams shape, returns the recognized text.
//
// KTD4 (see the migration plan): the browser's MediaRecorder produces
// `audio/webm; codecs=opus`. Azure's short-audio REST endpoint documents
// OGG-Opus and WAV; WebM acceptance is NOT guaranteed. We send the recorded
// MIME as-is and let the caller degrade (empty transcript → examiner loop still
// advances) on rejection. If WebM proves unsupported at runtime, the execution
// fallback is Azure Fast Transcription or the OpenRouter Gemini audio path.

const MAX_RETRIES = 3;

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

interface AzureSttResponse {
  RecognitionStatus?: string;
  DisplayText?: string;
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
 * Transcribe a single recorded answer to text. Retries on 429/5xx with backoff
 * (same posture as the Azure TTS client). Returns the recognized text, or an
 * empty string when Azure recognizes no speech.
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
    `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1` +
    `?language=${encodeURIComponent(lang)}`;

  const body = await toBlob(audio, mimeType);
  let lastError: SttError = new SttError("Azure transcription failed.");

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": apiKey,
        "Content-Type": mimeType,
        Accept: "application/json",
      },
      body,
      signal: signal ?? AbortSignal.timeout(30000),
    });

    if (response.ok) {
      const data = (await response.json()) as AzureSttResponse;
      // RecognitionStatus "Success" carries DisplayText; "NoMatch" / others have
      // no usable text → empty string so the examiner loop continues.
      if (data.RecognitionStatus === "Success") {
        return (data.DisplayText ?? "").trim();
      }
      return "";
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
