import "server-only";

const TTS_URL = "https://api.elevenlabs.io/v1/text-to-speech";
const OUTPUT_FORMAT = "mp3_44100_128";
// ElevenLabs free/starter tiers cap concurrent requests (free = 2). A cold
// listening exercise synthesizes many lines, so 429 "too many concurrent
// requests" is expected under burst — retry with backoff instead of failing
// the whole batch. Also retries transient 5xx.
const MAX_RETRIES = 3;

export class ElevenLabsError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "ElevenLabsError";
  }
}

interface SynthesizeParams {
  text: string;
  voiceId: string;
  modelId?: string;
  signal?: AbortSignal;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function synthesizeSpeech({
  text,
  voiceId,
  modelId,
  signal,
}: SynthesizeParams): Promise<ArrayBuffer> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) {
    throw new ElevenLabsError("ELEVENLABS_API_KEY is not configured.");
  }

  const model = modelId ?? process.env.ELEVENLABS_MODEL ?? "eleven_multilingual_v2";
  const url = `${TTS_URL}/${encodeURIComponent(voiceId)}?output_format=${OUTPUT_FORMAT}`;

  let lastError: ElevenLabsError = new ElevenLabsError("ElevenLabs synthesis failed.");

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, model_id: model }),
      // Fresh 30s timeout per attempt unless the caller supplied a signal.
      signal: signal ?? AbortSignal.timeout(30000),
    });

    if (response.ok) {
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("audio")) {
        const body = await response.text();
        throw new ElevenLabsError(
          `ElevenLabs returned non-audio response (${contentType}): ${body.slice(0, 200)}`,
        );
      }
      return response.arrayBuffer();
    }

    const errorBody = await response.text();
    lastError = new ElevenLabsError(
      `ElevenLabs ${response.status}: ${errorBody.slice(0, 500)}`,
      response.status,
    );

    // Retry only on rate-limit/concurrency (429) and transient server errors.
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) {
      throw lastError;
    }

    // Exponential backoff with jitter: ~0.6s, 1.2s, 2.4s.
    await sleep(600 * 2 ** attempt + Math.floor(Math.random() * 300));
  }

  throw lastError;
}
