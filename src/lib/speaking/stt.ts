import "server-only";

// Speech-to-text for candidate answers via ElevenLabs Scribe. Reuses the
// existing ELEVENLABS_API_KEY (no new vendor). Endpoint verified reachable:
// POST /v1/speech-to-text returns 422 without an audio body, i.e. it exists.
const STT_URL = "https://api.elevenlabs.io/v1/speech-to-text";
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
  signal?: AbortSignal;
}

/**
 * Transcribe a single recorded answer to text. Retries on 429/5xx with backoff
 * (same posture as the ElevenLabs TTS client). Returns the recognized text.
 */
export async function transcribeSpeech({
  audio,
  mimeType = "audio/webm",
  signal,
}: TranscribeParams): Promise<string> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new SttError("ELEVENLABS_API_KEY is not configured.");
  }
  const model = process.env.ELEVENLABS_STT_MODEL ?? "scribe_v1";

  // Normalise to a Blob backed by a plain ArrayBuffer (satisfies BlobPart typing
  // for Buffer/Uint8Array inputs that may be SharedArrayBuffer-backed).
  let blob: Blob;
  if (audio instanceof Blob) {
    blob = audio;
  } else {
    const src = audio instanceof Uint8Array ? audio : new Uint8Array(audio);
    const copy = new Uint8Array(src.byteLength);
    copy.set(src);
    blob = new Blob([copy], { type: mimeType });
  }
  let lastError: SttError = new SttError("ElevenLabs transcription failed.");

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    // FormData must be rebuilt each attempt (the body stream is consumed).
    const form = new FormData();
    form.append("file", blob, "answer.webm");
    form.append("model_id", model);

    const response = await fetch(STT_URL, {
      method: "POST",
      headers: { "xi-api-key": apiKey },
      body: form,
      signal: signal ?? AbortSignal.timeout(30000),
    });

    if (response.ok) {
      const data = (await response.json()) as { text?: string };
      return (data.text ?? "").trim();
    }

    const errorBody = await response.text();
    lastError = new SttError(
      `ElevenLabs STT ${response.status}: ${errorBody.slice(0, 500)}`,
      response.status,
    );

    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) {
      throw lastError;
    }
    await sleep(600 * 2 ** attempt + Math.floor(Math.random() * 300));
  }

  throw lastError;
}
