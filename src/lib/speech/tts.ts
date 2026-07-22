import "server-only";

import { synthesizeAzureSpeech } from "@/lib/azure/tts";
import {
  fallbackVoiceIds,
  resolveSpeechPlan,
  type SpeechContentType,
  type SpeechGender,
  type SpeechLocale,
  type SpeechPlan,
} from "@/lib/speech/profiles";

const OPENROUTER_SPEECH_URL = "https://openrouter.ai/api/v1/audio/speech";
const SYNTH_TIMEOUT_MS = 10_000;
const MAX_TRANSIENT_RETRIES = 1;

const AZURE_FALLBACK_VOICES: Record<SpeechLocale, Record<SpeechGender, string>> = {
  "en-GB": { female: "en-GB-SoniaNeural", male: "en-GB-RyanNeural" },
  "en-US": { female: "en-US-JennyNeural", male: "en-US-GuyNeural" },
  "es-ES": { female: "es-ES-ElviraNeural", male: "es-ES-AlvaroNeural" },
  "fr-FR": { female: "fr-FR-DeniseNeural", male: "fr-FR-HenriNeural" },
  "de-DE": { female: "de-DE-KatjaNeural", male: "de-DE-ConradNeural" },
};

export class SpeechSynthesisError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "SpeechSynthesisError";
  }
}

export interface SynthesizeSpeechParams {
  text: string;
  voiceId?: string;
  locale?: string;
  contentType: SpeechContentType;
  signal?: AbortSignal;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function synthesisSignal(signal?: AbortSignal): AbortSignal {
  const timeout = AbortSignal.timeout(SYNTH_TIMEOUT_MS);
  return signal ? AbortSignal.any([signal, timeout]) : timeout;
}

async function synthesizeWithOpenRouter(
  plan: SpeechPlan,
  signal?: AbortSignal,
): Promise<ArrayBuffer> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new SpeechSynthesisError("OPENROUTER_API_KEY is not configured.");

  let lastError = new SpeechSynthesisError(`Speech synthesis failed for ${plan.model}.`);
  for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
    const response = await fetch(OPENROUTER_SPEECH_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://nexaswork.com",
        "X-Title": "Nexas Work",
      },
      body: JSON.stringify({
        model: plan.model,
        input: plan.text,
        voice: plan.voice,
        response_format: "mp3",
        speed: plan.speed,
      }),
      signal: synthesisSignal(signal),
    });

    if (response.ok) {
      const contentType = response.headers.get("content-type") ?? "";
      const bytes = await response.arrayBuffer();
      if (!contentType.includes("audio") || bytes.byteLength < 256) {
        throw new SpeechSynthesisError(
          `${plan.model} returned invalid audio (${contentType}, ${bytes.byteLength} bytes).`,
        );
      }
      return bytes;
    }

    const body = await response.text();
    lastError = new SpeechSynthesisError(
      `OpenRouter TTS ${response.status} (${plan.model}): ${body.slice(0, 300)}`,
      response.status,
    );
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_TRANSIENT_RETRIES) throw lastError;
    await sleep(500 * 2 ** attempt + Math.floor(Math.random() * 200));
  }
  throw lastError;
}

/**
 * Synthesize one cacheable clip. The benchmark-selected voice is attempted
 * first, followed by a locale/gender-compatible OpenRouter voice and finally
 * the existing Azure resource when it is configured. Callers still receive a
 * normal MP3 ArrayBuffer regardless of which provider recovered the request.
 */
export async function synthesizeSpeech({
  text,
  voiceId,
  locale,
  contentType,
  signal,
}: SynthesizeSpeechParams): Promise<ArrayBuffer> {
  const primary = resolveSpeechPlan({ text, voiceId, locale, contentType });
  const candidates = [
    primary,
    ...fallbackVoiceIds(primary)
      .slice(0, 2)
      .map((fallbackVoice) =>
        resolveSpeechPlan({
          text,
          voiceId: fallbackVoice,
          locale: primary.locale,
          contentType,
        }),
      ),
  ];
  const errors: string[] = [];

  for (const candidate of candidates) {
    if (signal?.aborted) throw signal.reason;
    try {
      return await synthesizeWithOpenRouter(candidate, signal);
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  if (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION) {
    try {
      return await synthesizeAzureSpeech({
        text: primary.text,
        voiceId: AZURE_FALLBACK_VOICES[primary.locale][primary.gender],
        speed: primary.speed,
        signal,
      });
    } catch (error) {
      errors.push(error instanceof Error ? error.message : String(error));
    }
  }

  throw new SpeechSynthesisError(`Every speech provider failed: ${errors.join(" | ").slice(0, 900)}`);
}
