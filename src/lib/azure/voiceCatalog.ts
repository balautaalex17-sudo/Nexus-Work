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

// Cached per locale (en-GB, es-ES, …) so a mixed-exam app keeps each roster.
const cache = new Map<string, { pools: BritishVoicePools; at: number }>();

/**
 * Naturalness rank for an Azure voice ShortName (lower = more human-sounding):
 * 0 = Multilingual neural, 1 = standard neural. DragonHD voices are EXCLUDED from
 * the pools entirely (see the loop) because, although they sound the best, they
 * synthesize ~6x slower on the F0 free tier (past the synth timeout) and aren't in
 * the free quota — they fail in production. Multilingual is the most natural tier
 * that still synthesizes at normal speed.
 */
function naturalRank(shortName: string): number {
  if (/multilingual/i.test(shortName)) return 0;
  return 1;
}

/**
 * Azure neural voices for `locale` bucketed by gender, or null if the key/region
 * is missing, the request fails, or no voices for that locale are found — callers
 * fall back to the configured env/default pools in that case. `locale` defaults to
 * en-GB (the historical behaviour); DELE passes "es-ES".
 */
export async function fetchVoicePools(
  locale: string = process.env.AZURE_VOICE_LANG ?? "en-GB",
): Promise<BritishVoicePools | null> {
  const apiKey = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!apiKey || !region) return null;

  const cached = cache.get(locale);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.pools;

  const lang = locale;
  const url = `https://${region}.tts.speech.microsoft.com/cognitiveservices/voices/list`;

  try {
    const res = await fetch(url, {
      headers: { "Ocp-Apim-Subscription-Key": apiKey },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;

    const data = (await res.json()) as AzureVoice[];
    const voices = Array.isArray(data) ? data : [];

    const male: { name: string; rank: number }[] = [];
    const female: { name: string; rank: number }[] = [];

    for (const v of voices) {
      if (!v.ShortName || v.Locale !== lang) continue;
      // Skip child voices — exam audio uses adult speakers.
      if (/maisie/i.test(v.ShortName)) continue;
      // Exclude the DragonHD/NeuralHD tier: too slow on F0 (past the synth timeout)
      // and not covered by the free quota, so it fails in production.
      if (/dragonhd/i.test(v.ShortName)) continue;
      const rank = naturalRank(v.ShortName);
      const gender = (v.Gender ?? "").toLowerCase();
      if (gender === "male") male.push({ name: v.ShortName, rank });
      else if (gender === "female") female.push({ name: v.ShortName, rank });
    }

    // Return the full fast roster (DragonHD already excluded above) with the most
    // natural tier first: Multilingual (rank 0) before standard neural (rank 1).
    // Keeping the standard voices in the pool preserves listening's voice variety
    // (Multilingual alone is only ~1 voice per gender).
    const byNaturalness = (arr: { name: string; rank: number }[]): string[] =>
      [...arr].sort((a, b) => a.rank - b.rank).map((v) => v.name);
    const maleNames = byNaturalness(male);
    const femaleNames = byNaturalness(female);

    if (maleNames.length === 0 && femaleNames.length === 0) return null;

    const pools: BritishVoicePools = {
      male: maleNames,
      female: femaleNames,
      // Azure has no gender-neutral en-GB voice; narrate with a British voice
      // (prefer female calm narration, else any available).
      narrator: femaleNames.length ? femaleNames : maleNames,
    };
    cache.set(locale, { pools, at: Date.now() });
    return pools;
  } catch {
    return null;
  }
}

/** Back-compat alias — the historical en-GB-only fetch. Prefer fetchVoicePools(locale). */
export function fetchBritishVoicePools(): Promise<BritishVoicePools | null> {
  return fetchVoicePools();
}
