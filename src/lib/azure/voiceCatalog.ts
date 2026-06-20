import "server-only";

// Pulls the full en-GB neural voice roster from Azure AI Speech and buckets it by
// gender, so generation can assign random distinct British voices per exercise.
// Unlike the former ElevenLabs account-voices lookup, Azure exposes the SAME
// large en-GB roster to every key, which is what makes "use all voices randomly"
// real. Result is cached in-memory for an hour to avoid an API call per generate.
// Same contract as the old fetchBritishVoicePools: returns null on any failure so
// callers fall back to the configured env/default pools.

const CACHE_TTL_MS = 60 * 60 * 1000;

export interface BritishVoicePools {
  male: string[];
  female: string[];
  narrator: string[];
}

interface AzureVoice {
  ShortName?: string;
  Gender?: string;
  Locale?: string;
}

let cache: { pools: BritishVoicePools; at: number } | null = null;

/**
 * en-GB Azure neural voices bucketed by gender, or null if the key/region is
 * missing, the request fails, or no en-GB voices are found — callers fall back
 * to the configured env/default pools in that case.
 */
export async function fetchBritishVoicePools(): Promise<BritishVoicePools | null> {
  const apiKey = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!apiKey || !region) return null;

  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.pools;

  const lang = process.env.AZURE_VOICE_LANG ?? "en-GB";
  const url = `https://${region}.tts.speech.microsoft.com/cognitiveservices/voices/list`;

  try {
    const res = await fetch(url, {
      headers: { "Ocp-Apim-Subscription-Key": apiKey },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as AzureVoice[];
    const voices = Array.isArray(data) ? data : [];

    const male: string[] = [];
    const female: string[] = [];

    for (const v of voices) {
      if (!v.ShortName || v.Locale !== lang) continue;
      // Skip child voices — exam audio uses adult speakers.
      if (/maisie/i.test(v.ShortName)) continue;
      const gender = (v.Gender ?? "").toLowerCase();
      if (gender === "male") male.push(v.ShortName);
      else if (gender === "female") female.push(v.ShortName);
    }

    if (male.length === 0 && female.length === 0) return null;

    const pools: BritishVoicePools = {
      male,
      female,
      // Azure has no gender-neutral en-GB voice; narrate with a British voice
      // (prefer female calm narration, else any available).
      narrator: female.length ? female : male,
    };
    cache = { pools, at: Date.now() };
    return pools;
  } catch {
    return null;
  }
}
