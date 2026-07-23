import "server-only";

import { transcribeSpeech as transcribeAzureSpeech } from "@/lib/azure/stt";
import { withAiSlot } from "@/lib/gemini/client";

const OPENROUTER_STT_URL = "https://openrouter.ai/api/v1/audio/transcriptions";
const DEFAULT_STT_MODEL = "openai/whisper-large-v3";
const TRANSCRIPTION_TIMEOUT_MS = 30_000;

export type SpeechAudio = ArrayBuffer | Blob | Uint8Array;

export interface TranscribeSpeechParams {
  audio: SpeechAudio;
  mimeType?: string;
  language?: string;
  signal?: AbortSignal;
}

export class SpeechTranscriptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "SpeechTranscriptionError";
  }
}

const MIME_FORMATS: Record<string, string> = {
  "audio/aac": "aac",
  "audio/flac": "flac",
  "audio/mp4": "m4a",
  "audio/mpeg": "mp3",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/webm": "webm",
  "audio/x-m4a": "m4a",
  "audio/x-wav": "wav",
};

export function openRouterAudioFormat(mimeType: string): string {
  const baseType = mimeType.split(";")[0]?.trim().toLowerCase();
  const format = baseType ? MIME_FORMATS[baseType] : undefined;
  if (!format) {
    throw new SpeechTranscriptionError(`Unsupported recording type: ${baseType || "unknown"}.`);
  }
  return format;
}

export async function audioToBase64(audio: SpeechAudio): Promise<string> {
  if (audio instanceof Blob) {
    return Buffer.from(await audio.arrayBuffer()).toString("base64");
  }
  return Buffer.from(audio instanceof Uint8Array ? audio : new Uint8Array(audio)).toString("base64");
}

function providerSignal(signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(TRANSCRIPTION_TIMEOUT_MS);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

function languageCode(language?: string): string {
  return (language ?? process.env.AZURE_STT_LANG ?? "en-GB").split("-")[0]?.toLowerCase() || "en";
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function transcribeWithOpenRouter({
  audio,
  mimeType = "audio/webm",
  language,
  signal,
}: TranscribeSpeechParams): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new SpeechTranscriptionError("OPENROUTER_API_KEY is not configured.");

  const data = await audioToBase64(audio);
  const format = openRouterAudioFormat(mimeType);
  const model = process.env.OPENROUTER_STT_MODEL?.trim() || DEFAULT_STT_MODEL;

  return withAiSlot(async () => {
    const response = await fetch(OPENROUTER_STT_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_REFERER ?? "https://nexaswork.com",
        "X-Title": "Nexas Work",
      },
      body: JSON.stringify({
        model,
        input_audio: { data, format },
        language: languageCode(language),
        temperature: 0,
      }),
      signal: providerSignal(signal),
    });

    if (!response.ok) {
      throw new SpeechTranscriptionError(
        `OpenRouter STT ${response.status}: ${(await response.text()).slice(0, 300)}`,
      );
    }

    const result = (await response.json()) as { text?: unknown };
    return typeof result.text === "string" ? result.text.trim() : "";
  });
}

/**
 * Transcribe browser recordings through OpenRouter, whose STT endpoint accepts
 * WebM/Opus and M4A directly. Azure Fast Transcription remains a configured
 * fallback so one provider outage does not erase a learner's spoken answer.
 */
export async function transcribeSpeech(input: TranscribeSpeechParams): Promise<string> {
  const errors: string[] = [];

  if (process.env.OPENROUTER_API_KEY) {
    try {
      const transcript = await transcribeWithOpenRouter(input);
      if (transcript) return transcript;
      errors.push("OpenRouter returned no recognized speech.");
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }

  if (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION) {
    try {
      const transcript = await transcribeAzureSpeech(input);
      if (transcript) return transcript;
      errors.push("Azure returned no recognized speech.");
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }

  throw new SpeechTranscriptionError(
    `Every transcription provider failed: ${errors.join(" | ").slice(0, 900) || "none configured"}`,
  );
}
