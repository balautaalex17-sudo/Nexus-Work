import "server-only";

import { transcribeSpeech as transcribeAzureSpeech } from "@/lib/azure/stt";
import { withAiSlot } from "@/lib/gemini/client";

const OPENROUTER_STT_URL = "https://openrouter.ai/api/v1/audio/transcriptions";
const DEFAULT_SHORT_STT_MODEL = "openai/whisper-large-v3";
const DEFAULT_EXTENDED_STT_MODEL = "openai/gpt-4o-transcribe";
const DEFAULT_EXTENDED_THRESHOLD_MS = 12_000;
const TRANSCRIPTION_TIMEOUT_MS = 30_000;
const CONTINUATION_WORDS = new Set([
  "a",
  "an",
  "and",
  "because",
  "but",
  "of",
  "or",
  "so",
  "than",
  "that",
  "the",
  "to",
  "very",
  "with",
  "y",
  "pero",
  "porque",
  "muy",
  "el",
  "la",
  "de",
  "con",
  "o",
  "que",
  "et",
  "mais",
  "parce",
  "très",
  "le",
  "avec",
  "ou",
  "und",
  "aber",
  "weil",
  "sehr",
  "der",
  "die",
  "das",
  "zu",
  "mit",
  "oder",
  "dass",
]);

export type SpeechAudio = ArrayBuffer | Blob | Uint8Array;

export interface TranscribeSpeechParams {
  audio: SpeechAudio;
  mimeType?: string;
  /** Full target locale. OpenRouter receives ISO-639-1; Azure keeps BCP-47. */
  language?: string;
  /** Measured browser recording duration used for short/extended routing. */
  durationMs?: number;
  /** First-to-last voice span, excluding startup and trailing silence. */
  speechDurationMs?: number;
  /** Bounded task vocabulary. Applied only by providers that support hints. */
  context?: string;
  signal?: AbortSignal;
}

export interface SpeechTranscriptionResult {
  text: string;
  model: string;
  /** True when the final provider outputs materially disagree or look truncated. */
  needsReview: boolean;
  agreement: number | null;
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

function wordTokens(text: string): string[] {
  return text
    .normalize("NFC")
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}']+/gu, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function editDistance(left: string[], right: string[]): number {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= right.length; column += 1) {
      current[column] = Math.min(
        current[column - 1] + 1,
        previous[column] + 1,
        previous[column - 1] + (left[row - 1] === right[column - 1] ? 0 : 1),
      );
    }
    for (let column = 0; column < current.length; column += 1) {
      previous[column] = current[column];
    }
  }
  return previous[right.length];
}

export function transcriptAgreement(left: string, right: string): number {
  const leftWords = wordTokens(left);
  const rightWords = wordTokens(right);
  const denominator = Math.max(leftWords.length, rightWords.length);
  if (denominator === 0) return 1;
  return Math.max(0, 1 - editDistance(leftWords, rightWords) / denominator);
}

export function transcriptLooksUncertain(text: string, durationMs = 0): boolean {
  const words = wordTokens(text);
  if (words.length === 0) return true;
  if (durationMs >= 3_000 && words.length <= 2) return true;
  if (durationMs >= 6_000 && !/[.!?…]["'’”)]*$/u.test(text.trim())) return true;
  if (durationMs >= 3_500 && CONTINUATION_WORDS.has(words.at(-1) ?? "")) return true;
  const speechSeconds = Math.max(1, durationMs / 1_000);
  return durationMs >= 8_000 && words.length / speechSeconds < 0.55;
}

function extendedThresholdMs(): number {
  const configured = Number(process.env.OPENROUTER_EXTENDED_STT_MIN_MS);
  return Number.isFinite(configured) && configured >= 3_000
    ? configured
    : DEFAULT_EXTENDED_THRESHOLD_MS;
}

export function transcriptionModels(durationMs = 0): [string, string] {
  const shortModel = process.env.OPENROUTER_STT_MODEL?.trim() || DEFAULT_SHORT_STT_MODEL;
  const extendedModel =
    process.env.OPENROUTER_EXTENDED_STT_MODEL?.trim() || DEFAULT_EXTENDED_STT_MODEL;
  return durationMs >= extendedThresholdMs()
    ? [extendedModel, shortModel]
    : [shortModel, extendedModel];
}

interface ProviderTranscript {
  text: string;
  model: string;
}

async function transcribeWithOpenRouter(
  {
    audio,
    mimeType = "audio/webm",
    language,
    context,
    signal,
  }: TranscribeSpeechParams,
  model: string,
): Promise<ProviderTranscript> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new SpeechTranscriptionError("OPENROUTER_API_KEY is not configured.");

  const data = await audioToBase64(audio);
  const format = openRouterAudioFormat(mimeType);
  const boundedContext = context?.replace(/\s+/g, " ").trim().slice(0, 600);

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
        ...(boundedContext
          ? { provider: { options: { groq: { prompt: boundedContext } } } }
          : {}),
      }),
      signal: providerSignal(signal),
    });

    if (!response.ok) {
      throw new SpeechTranscriptionError(
        `OpenRouter STT ${response.status} (${model}): ${(await response.text()).slice(0, 300)}`,
      );
    }

    const result = (await response.json()) as { text?: unknown };
    return {
      text: typeof result.text === "string" ? result.text.trim() : "",
      model,
    };
  });
}

/**
 * Short answers stay on Whisper, which retained more words in the measured
 * six-second learner clip. Extended answers use GPT-4o Transcribe, which cut
 * corpus WER on five real learner recordings, while Whisper runs in parallel
 * as a disagreement check. Suspicious short answers receive the same check.
 */
export async function transcribeSpeech(
  input: TranscribeSpeechParams,
): Promise<SpeechTranscriptionResult> {
  const errors: string[] = [];
  const recordingDurationMs = input.durationMs ?? 0;
  const speechDurationMs =
    input.speechDurationMs === undefined
      ? recordingDurationMs
      : Math.min(
          Math.max(0, input.speechDurationMs),
          recordingDurationMs > 0 ? recordingDurationMs : input.speechDurationMs,
        );
  const [primaryModel, reviewModel] = transcriptionModels(speechDurationMs);
  const isExtendedSpeech = speechDurationMs >= extendedThresholdMs();
  // A long file with a short utterance still deserves a second opinion, but
  // startup/thinking/trailing silence must not choose the extended model.
  const requiresCrossCheck =
    isExtendedSpeech || recordingDurationMs >= extendedThresholdMs();

  if (process.env.OPENROUTER_API_KEY) {
    let primary: ProviderTranscript | null = null;
    let review: ProviderTranscript | null = null;

    if (requiresCrossCheck && primaryModel !== reviewModel) {
      const [primaryResult, reviewResult] = await Promise.allSettled([
        transcribeWithOpenRouter(input, primaryModel),
        transcribeWithOpenRouter(input, reviewModel),
      ]);
      if (primaryResult.status === "fulfilled") primary = primaryResult.value;
      else errors.push(errorMessage(primaryResult.reason));
      if (reviewResult.status === "fulfilled") review = reviewResult.value;
      else errors.push(errorMessage(reviewResult.reason));
    } else {
      try {
        primary = await transcribeWithOpenRouter(input, primaryModel);
      } catch (error) {
        errors.push(errorMessage(error));
      }
      if (!primary?.text || transcriptLooksUncertain(primary.text, speechDurationMs)) {
        try {
          if (reviewModel !== primaryModel) {
            review = await transcribeWithOpenRouter(input, reviewModel);
          }
        } catch (error) {
          errors.push(errorMessage(error));
        }
      }
    }

    const chosen = primary?.text ? primary : review?.text ? review : null;
    if (chosen) {
      const other = chosen === primary ? review : primary;
      const agreement = other?.text ? transcriptAgreement(chosen.text, other.text) : null;
      const lostPrimary = chosen !== primary;
      const missingRequiredCrossCheck = requiresCrossCheck && !other?.text;
      return {
        text: chosen.text,
        model: chosen.model,
        needsReview:
          lostPrimary ||
          missingRequiredCrossCheck ||
          transcriptLooksUncertain(chosen.text, speechDurationMs) ||
          (agreement !== null && agreement < 0.72),
        agreement,
      };
    }
    errors.push("OpenRouter returned no recognized speech.");
  }

  if (process.env.AZURE_SPEECH_KEY && process.env.AZURE_SPEECH_REGION) {
    try {
      const transcript = await transcribeAzureSpeech(input);
      if (transcript) {
        return {
          text: transcript,
          model: "azure-fast-transcription",
          needsReview: transcriptLooksUncertain(transcript, speechDurationMs),
          agreement: null,
        };
      }
      errors.push("Azure returned no recognized speech.");
    } catch (error) {
      errors.push(errorMessage(error));
    }
  }

  throw new SpeechTranscriptionError(
    `Every transcription provider failed: ${errors.join(" | ").slice(0, 900) || "none configured"}`,
  );
}
