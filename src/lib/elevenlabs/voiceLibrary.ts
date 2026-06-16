import "server-only";

// Pulls the British voices available in the ElevenLabs account and buckets them
// by gender so generation can assign random distinct voices per exercise.
// Result is cached in-memory for an hour to avoid an API call on every generate.

const VOICES_URL = "https://api.elevenlabs.io/v1/voices";
const CACHE_TTL_MS = 60 * 60 * 1000;

export interface BritishVoicePools {
  male: string[];
  female: string[];
  narrator: string[];
}

interface ElevenLabsVoice {
  voice_id?: string;
  labels?: { accent?: string; gender?: string } | null;
}

let cache: { pools: BritishVoicePools; at: number } | null = null;

function isBritish(accent?: string): boolean {
  if (!accent) return false;
  return /brit|england|\buk\b|en-?gb|received pronunciation|\brp\b/i.test(accent);
}

/**
 * British ElevenLabs voices bucketed by gender, or null if the API key is
 * missing, the request fails, or no British voices are found — callers should
 * fall back to the configured env/default pools in that case.
 */
export async function fetchBritishVoicePools(): Promise<BritishVoicePools | null> {
  const apiKey = process.env.ELEVENLABS_API_KEY;
  if (!apiKey) return null;

  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.pools;

  try {
    const res = await fetch(VOICES_URL, {
      headers: { "xi-api-key": apiKey },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as { voices?: ElevenLabsVoice[] };
    const voices = Array.isArray(data.voices) ? data.voices : [];

    const male: string[] = [];
    const female: string[] = [];
    const neutral: string[] = [];

    for (const v of voices) {
      if (!v.voice_id || !isBritish(v.labels?.accent)) continue;
      const gender = (v.labels?.gender ?? "").toLowerCase();
      if (gender === "male") male.push(v.voice_id);
      else if (gender === "female") female.push(v.voice_id);
      else neutral.push(v.voice_id);
    }

    if (male.length === 0 && female.length === 0 && neutral.length === 0) {
      return null;
    }

    const pools: BritishVoicePools = {
      male,
      female,
      // Prefer a neutral British voice for narration, else borrow any British voice.
      narrator: neutral.length ? neutral : female.length ? female : male,
    };
    cache = { pools, at: Date.now() };
    return pools;
  } catch {
    return null;
  }
}
