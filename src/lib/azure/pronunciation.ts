import "server-only";

// Azure Pronunciation Assessment — runs on the SAME Speech key/region and the
// same short-audio endpoint as STT (stt.ts), with two extras: `format=detailed`
// and a `Pronunciation-Assessment` header carrying a base64 JSON config. The
// detailed response gives per-word accuracy + error types + phonemes + word
// timestamps (offsets/durations) that fluency.ts turns into WPM/pause metrics.
//
// BEST-EFFORT: returns null on ANY failure (non-2xx, format rejection — the
// documented webm/opus risk — no result, or parse error). Callers degrade to the
// existing OpenRouter Gemini-audio pronunciation band; the score never breaks.

const MAX_RETRIES = 2;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function toBlob(audio: ArrayBuffer | Blob | Uint8Array, mimeType: string): Promise<Blob> {
  if (audio instanceof Blob) return audio;
  const src = audio instanceof Uint8Array ? audio : new Uint8Array(audio);
  const copy = new Uint8Array(src.byteLength);
  copy.set(src);
  return new Blob([copy], { type: mimeType });
}

export interface AssessedPhoneme {
  phoneme: string;
  accuracy: number; // 0-100
}

export interface AssessedWord {
  word: string;
  accuracy: number; // 0-100
  errorType: string; // "None" | "Mispronunciation" | "Omission" | "Insertion"
  offsetTicks: number; // 100-ns ticks
  durationTicks: number;
  phonemes: AssessedPhoneme[];
}

export interface PronunciationAssessmentResult {
  accuracy: number; // overall 0-100
  fluency: number;
  completeness: number;
  pron: number;
  words: AssessedWord[];
}

interface AzureDetailedResponse {
  RecognitionStatus?: string;
  NBest?: Array<{
    PronunciationAssessment?: {
      AccuracyScore?: number;
      FluencyScore?: number;
      CompletenessScore?: number;
      PronScore?: number;
    };
    Words?: Array<{
      Word?: string;
      Offset?: number;
      Duration?: number;
      PronunciationAssessment?: { AccuracyScore?: number; ErrorType?: string };
      Phonemes?: Array<{ Phoneme?: string; PronunciationAssessment?: { AccuracyScore?: number } }>;
    }>;
  }>;
}

function buildConfigHeader(referenceText: string): string {
  const config = {
    ReferenceText: referenceText,
    GradingSystem: "HundredMark",
    Granularity: "Phoneme",
    Dimension: "Comprehensive",
    EnableMiscue: false,
  };
  // Base64 of the JSON config (UTF-8).
  return Buffer.from(JSON.stringify(config), "utf-8").toString("base64");
}

/**
 * Assess pronunciation of one recorded clip. `referenceText` is the script for
 * scripted contexts (shadowing model answer / a drill word); leave empty for
 * open answers (self-reference, miscue off). Returns null on any failure.
 */
export async function assessPronunciation(input: {
  audio: ArrayBuffer | Blob | Uint8Array;
  mimeType?: string;
  referenceText?: string;
  // BCP-47 locale to assess against (e.g. "es-ES" for DELE). Defaults to the env
  // / "en-GB" so English exams are unchanged; Spanish audio assessed against the
  // English phoneme set scores meaningless accuracy.
  language?: string;
  signal?: AbortSignal;
}): Promise<PronunciationAssessmentResult | null> {
  const apiKey = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!apiKey || !region) return null;

  const lang = input.language ?? process.env.AZURE_STT_LANG ?? "en-GB";
  const mimeType = input.mimeType ?? "audio/webm";
  const url =
    `https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1` +
    `?language=${encodeURIComponent(lang)}&format=detailed`;

  const body = await toBlob(input.audio, mimeType);
  const header = buildConfigHeader(input.referenceText ?? "");

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Ocp-Apim-Subscription-Key": apiKey,
          "Content-Type": mimeType,
          Accept: "application/json",
          "Pronunciation-Assessment": header,
        },
        body,
        signal: input.signal ?? AbortSignal.timeout(30000),
      });
    } catch {
      return null; // network / abort — degrade
    }

    if (response.ok) {
      try {
        const data = (await response.json()) as AzureDetailedResponse;
        if (data.RecognitionStatus !== "Success") return null;
        const best = data.NBest?.[0];
        const overall = best?.PronunciationAssessment;
        if (!best || !overall) return null;
        const words: AssessedWord[] = (best.Words ?? []).map((w) => ({
          word: String(w.Word ?? ""),
          accuracy: Number(w.PronunciationAssessment?.AccuracyScore ?? 0),
          errorType: String(w.PronunciationAssessment?.ErrorType ?? "None"),
          offsetTicks: Number(w.Offset ?? 0),
          durationTicks: Number(w.Duration ?? 0),
          phonemes: (w.Phonemes ?? []).map((p) => ({
            phoneme: String(p.Phoneme ?? ""),
            accuracy: Number(p.PronunciationAssessment?.AccuracyScore ?? 0),
          })),
        }));
        return {
          accuracy: Number(overall.AccuracyScore ?? 0),
          fluency: Number(overall.FluencyScore ?? 0),
          completeness: Number(overall.CompletenessScore ?? 0),
          pron: Number(overall.PronScore ?? 0),
          words,
        };
      } catch {
        return null;
      }
    }

    // Retry only transient errors; everything else (incl. 400 format reject) degrades.
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) return null;
    await sleep(500 * 2 ** attempt + Math.floor(Math.random() * 200));
  }

  return null;
}
