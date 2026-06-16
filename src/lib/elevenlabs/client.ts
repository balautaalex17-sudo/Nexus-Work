import "server-only";

const TTS_URL = "https://api.elevenlabs.io/v1/text-to-speech";
const OUTPUT_FORMAT = "mp3_44100_128";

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

  const response = await fetch(
    `${TTS_URL}/${encodeURIComponent(voiceId)}?output_format=${OUTPUT_FORMAT}`,
    {
      method: "POST",
      headers: {
        "xi-api-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, model_id: model }),
      signal: signal ?? AbortSignal.timeout(30000),
    },
  );

  if (!response.ok) {
    const errorBody = await response.text();
    throw new ElevenLabsError(
      `ElevenLabs ${response.status}: ${errorBody.slice(0, 500)}`,
      response.status,
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("audio")) {
    const body = await response.text();
    throw new ElevenLabsError(
      `ElevenLabs returned non-audio response (${contentType}): ${body.slice(0, 200)}`,
    );
  }

  return response.arrayBuffer();
}
