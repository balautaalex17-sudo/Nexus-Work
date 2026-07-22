import "server-only";

// Text-to-speech via Azure AI Speech (free F0 tier). Drop-in replacement for the
// former ElevenLabs client: same SynthesizeParams shape and ArrayBuffer return,
// so the listening + speaking-media caches call it unchanged. `voiceId` carries
// an Azure voice ShortName (e.g. "en-GB-Sonia:DragonHDLatestNeural"); `modelId` is accepted for
// signature/cache-key compatibility but Azure picks the model from the voice.
//
// Key-based REST: the F0 subscription key authenticates the cognitiveservices/v1
// endpoint directly (no OAuth token exchange). Audio is returned as mp3 and the
// caller uploads it to Supabase Storage, so the browser never talks to Azure.

// 48kHz/96kbps mono mp3: clearer, fuller speech than the old 24kHz/48kbps (less
// compression "AI" fuzz). Azure neural/HD voices are free on F0, so quality is
// the only trade vs ~2x file size — fine for short, CDN-cached clips. Override
// with AZURE_SPEECH_TTS_FORMAT. NB: the audio cache key does NOT include format,
// so a format change alone won't re-synth existing clips — only a voiceId change
// (which this migration also makes) invalidates the cache.
const DEFAULT_OUTPUT_FORMAT = "audio-48khz-96kbitrate-mono-mp3";
// Azure F0 caps transactions per second; a cold listening exercise bursts many
// blocks, so 429 (throttle) is expected — retry with backoff, honor Retry-After.
// Also retries transient 5xx.
const MAX_RETRIES = 3;
// Per-attempt synthesis timeout. Multilingual/standard neural voices synthesize a
// full block in ~7-15s on F0; 45s leaves headroom for F0 latency spikes without
// the route's maxDuration (120-200s) ever 504-ing first.
const SYNTH_TIMEOUT_MS = 45000;

// DragonHD ("NeuralHD") voices sound the most natural BUT synthesize ~6x slower on
// the F0 free tier (60s+ for a normal block — past SYNTH_TIMEOUT_MS) and are not
// covered by the free neural quota, so they fail in production with the audio
// silently degrading to transcript-only. Remap any DragonHD voice to its fast
// neural equivalent, preserving speaker identity where a plain-neural version
// exists (Sonia/Ryan) and using the natural Multilingual tier otherwise (Ada/Ollie).
// This also rescues OLDER exercises that baked a DragonHD voiceId into their stored
// JSONB at generation time — they can't be re-baked, but synthesis remaps them here.
const DRAGON_HD_FALLBACK: Record<string, string> = {
  "en-GB-Sonia:DragonHDLatestNeural": "en-GB-SoniaNeural",
  "en-GB-Ryan:DragonHDLatestNeural": "en-GB-RyanNeural",
  "en-GB-Ada:DragonHDLatestNeural": "en-GB-AdaMultilingualNeural",
  "en-GB-Ollie:DragonHDLatestNeural": "en-GB-OllieMultilingualNeural",
};

function resolveFastVoice(voiceId: string): string {
  if (DRAGON_HD_FALLBACK[voiceId]) return DRAGON_HD_FALLBACK[voiceId];
  // Any other DragonHD/NeuralHD voice → a safe, fast en-GB default.
  if (/dragonhd/i.test(voiceId)) return "en-GB-SoniaNeural";
  return voiceId;
}

// The SSML xml:lang must match the VOICE's locale, not a global env. An es-ES
// voice (DELE) wrapped in xml:lang='en-GB' mis-pronounces Spanish — worst on the
// Multilingual voices, where xml:lang actively selects the spoken language. Azure
// ShortNames are "{lang}-{REGION}-{Name}…" (e.g. "es-ES-ElviraNeural"), so the
// first two segments are the locale. Falls back to the env / "en-GB" for any
// non-standard id, so English voices resolve "en-GB" exactly as before (R1).
function localeFromVoiceId(voiceId: string): string | null {
  const match = /^([a-z]{2}-[A-Z]{2})-/.exec(voiceId);
  return match ? match[1] : null;
}

export class AzureSpeechError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "AzureSpeechError";
  }
}

export interface AzureSynthesizeParams {
  text: string;
  voiceId: string;
  modelId?: string;
  signal?: AbortSignal;
  speed?: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Escape the five XML special characters so arbitrary text is SSML-safe. */
function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function buildSsml(text: string, voiceName: string, lang: string, speed: number): string {
  const rate = `${Math.round((Math.min(2, Math.max(0.5, speed)) - 1) * 100)}%`;
  return (
    `<speak version='1.0' xmlns:mstts='http://www.w3.org/2001/mstts' xml:lang='${lang}'>` +
    `<voice xml:lang='${lang}' name='${voiceName}'>` +
    `<mstts:silence type='Leading-exact' value='35ms'/>` +
    `<mstts:silence type='Tailing-exact' value='90ms'/>` +
    `<prosody rate='${rate}'>${escapeXml(text)}</prosody>` +
    `</voice>` +
    `</speak>`
  );
}

export async function synthesizeAzureSpeech({
  text,
  voiceId,
  signal,
  speed = 1,
}: AzureSynthesizeParams): Promise<ArrayBuffer> {
  const apiKey = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!apiKey || !region) {
    throw new AzureSpeechError(
      "AZURE_SPEECH_KEY and AZURE_SPEECH_REGION must be configured.",
    );
  }

  const outputFormat = process.env.AZURE_SPEECH_TTS_FORMAT ?? DEFAULT_OUTPUT_FORMAT;
  const resolvedVoice = resolveFastVoice(voiceId);
  // Derive the SSML language from the (resolved) voice so es-ES DELE voices speak
  // Spanish; only fall back to the env / "en-GB" for a non-standard ShortName.
  const lang = localeFromVoiceId(resolvedVoice) ?? process.env.AZURE_VOICE_LANG ?? "en-GB";
  const url = `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`;
  const ssml = buildSsml(text, resolvedVoice, lang, speed);

  let lastError: AzureSpeechError = new AzureSpeechError("Azure synthesis failed.");

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt += 1) {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Ocp-Apim-Subscription-Key": apiKey,
        "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": outputFormat,
        // Azure's TTS REST endpoint requires a User-Agent header.
        "User-Agent": "nexus-work",
      },
      body: ssml,
      // Fresh timeout per attempt unless the caller supplied a signal.
      signal: signal ?? AbortSignal.timeout(SYNTH_TIMEOUT_MS),
    });

    if (response.ok) {
      const contentType = response.headers.get("content-type") ?? "";
      if (!contentType.includes("audio")) {
        const body = await response.text();
        throw new AzureSpeechError(
          `Azure returned non-audio response (${contentType}): ${body.slice(0, 200)}`,
        );
      }
      return response.arrayBuffer();
    }

    const errorBody = await response.text();
    lastError = new AzureSpeechError(
      `Azure TTS ${response.status}: ${errorBody.slice(0, 500)}`,
      response.status,
    );

    // Retry only on throttle (429) and transient server errors.
    const retryable = response.status === 429 || response.status >= 500;
    if (!retryable || attempt === MAX_RETRIES) {
      throw lastError;
    }

    // Honor Retry-After when present, else exponential backoff with jitter.
    const retryAfter = Number(response.headers.get("retry-after"));
    const backoff = Number.isFinite(retryAfter) && retryAfter > 0
      ? retryAfter * 1000
      : 600 * 2 ** attempt + Math.floor(Math.random() * 300);
    await sleep(backoff);
  }

  throw lastError;
}
