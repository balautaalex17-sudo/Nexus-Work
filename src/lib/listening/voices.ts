import { fetchVoicePools } from "@/lib/azure/voiceCatalog";

// Azure en-GB neural voice ShortNames. The catalog (fetchBritishVoicePools) pulls
// the live roster and PREFERS the most natural-sounding FAST tier (Multilingual →
// then standard neural), so newly generated audio sounds human without the latency
// penalty. These are the fallback pools used when the API is unavailable. Each env
// var accepts comma-separated ShortNames. Verify names against
// GET .../cognitiveservices/voices/list for your region.
//
// NB: the DragonHD ("NeuralHD") tier is deliberately NOT used. It sounds the best
// but synthesizes ~6x slower on the F0 free tier (60s+ per block — past the synth
// timeout) and is not in the free quota, so it fails in production (audio degrades
// to transcript-only). Multilingual is the most natural tier that stays fast. The
// TTS layer also remaps any stray DragonHD voiceId to a fast equivalent as a guard.

// Fast natural-tier fallback pools (Multilingual first, then standard neural for
// variety). Used for voice variation across Parts 1/2/3.
const DEFAULT_MALE_VOICES = [
  "en-GB-OllieMultilingualNeural",
  "en-GB-RyanNeural",
  "en-GB-AlfieNeural",
  "en-GB-ThomasNeural",
];
const DEFAULT_FEMALE_VOICES = [
  "en-GB-AdaMultilingualNeural",
  "en-GB-SoniaNeural",
  "en-GB-LibbyNeural",
  "en-GB-HollieNeural",
];
const DEFAULT_NARRATOR_VOICE = "en-GB-SoniaNeural";

// Curated "best fitted" shortlist — used for the Part 4 interview, where two
// polished conversational voices read better than fully-random roster picks.
// Multilingual + a clear standard neural per gender: natural and fast.
const DEFAULT_BEST_MALE_VOICES = [
  "en-GB-OllieMultilingualNeural",
  "en-GB-RyanNeural",
];
const DEFAULT_BEST_FEMALE_VOICES = [
  "en-GB-AdaMultilingualNeural",
  "en-GB-SoniaNeural",
];

// Spanish (es-ES) fallback pools for DELE listening/speaking — fast natural tier
// (Multilingual first, then standard neural). Used when the live Azure es-ES fetch
// is unavailable; the live roster overrides these. Peninsular Spanish for v1.
const ES_MALE_VOICES = [
  "es-ES-AlvaroNeural",
  "es-ES-ArnauNeural",
  "es-ES-DarioNeural",
  "es-ES-TeoNeural",
];
const ES_FEMALE_VOICES = [
  "es-ES-XimenaMultilingualNeural",
  "es-ES-ElviraNeural",
  "es-ES-AbrilNeural",
  "es-ES-EstrellaNeural",
];
const ES_NARRATOR_VOICE = "es-ES-ElviraNeural";
const ES_BEST_MALE_VOICES = ["es-ES-AlvaroNeural", "es-ES-ArnauNeural"];
const ES_BEST_FEMALE_VOICES = ["es-ES-XimenaMultilingualNeural", "es-ES-ElviraNeural"];

// French (fr-FR) fallback pools for DELF listening/speaking — fast natural tier
// (Multilingual first, then standard neural). Used when the live Azure fr-FR fetch
// is unavailable; the live roster overrides these. Metropolitan French for v1.
const FR_MALE_VOICES = [
  "fr-FR-RemyMultilingualNeural",
  "fr-FR-HenriNeural",
  "fr-FR-AlainNeural",
  "fr-FR-ClaudeNeural",
];
const FR_FEMALE_VOICES = [
  "fr-FR-VivienneMultilingualNeural",
  "fr-FR-DeniseNeural",
  "fr-FR-EloiseNeural",
  "fr-FR-CoralieNeural",
];
const FR_NARRATOR_VOICE = "fr-FR-DeniseNeural";
const FR_BEST_MALE_VOICES = ["fr-FR-RemyMultilingualNeural", "fr-FR-HenriNeural"];
const FR_BEST_FEMALE_VOICES = ["fr-FR-VivienneMultilingualNeural", "fr-FR-DeniseNeural"];

// German (de-DE) fallback pools for Goethe-Zertifikat listening/speaking — fast
// natural tier (Multilingual first, then standard neural). Used when the live
// Azure de-DE fetch is unavailable; the live roster overrides these.
const DE_MALE_VOICES = [
  "de-DE-FlorianMultilingualNeural",
  "de-DE-ConradNeural",
  "de-DE-KillianNeural",
  "de-DE-KasperNeural",
];
const DE_FEMALE_VOICES = [
  "de-DE-SeraphinaMultilingualNeural",
  "de-DE-KatjaNeural",
  "de-DE-AmalaNeural",
  "de-DE-TanjaNeural",
];
const DE_NARRATOR_VOICE = "de-DE-KatjaNeural";
const DE_BEST_MALE_VOICES = ["de-DE-FlorianMultilingualNeural", "de-DE-ConradNeural"];
const DE_BEST_FEMALE_VOICES = ["de-DE-SeraphinaMultilingualNeural", "de-DE-KatjaNeural"];

// American English (en-US) fallback pools for TOEFL listening/speaking — fast
// natural tier (Multilingual first, then standard neural). Used when the live
// Azure en-US fetch is unavailable; the live roster overrides these.
const US_MALE_VOICES = [
  "en-US-AndrewMultilingualNeural",
  "en-US-BrianMultilingualNeural",
  "en-US-GuyNeural",
  "en-US-DavisNeural",
];
const US_FEMALE_VOICES = [
  "en-US-AvaMultilingualNeural",
  "en-US-EmmaMultilingualNeural",
  "en-US-JennyNeural",
  "en-US-AriaNeural",
];
const US_NARRATOR_VOICE = "en-US-JennyNeural";
const US_BEST_MALE_VOICES = ["en-US-AndrewMultilingualNeural", "en-US-GuyNeural"];
const US_BEST_FEMALE_VOICES = ["en-US-AvaMultilingualNeural", "en-US-JennyNeural"];

interface LocaleVoicePools {
  male: string[];
  female: string[];
  narrator: string;
  bestMale: string[];
  bestFemale: string[];
}

const POOLS_BY_LOCALE: Record<string, LocaleVoicePools> = {
  "en-GB": {
    male: DEFAULT_MALE_VOICES,
    female: DEFAULT_FEMALE_VOICES,
    narrator: DEFAULT_NARRATOR_VOICE,
    bestMale: DEFAULT_BEST_MALE_VOICES,
    bestFemale: DEFAULT_BEST_FEMALE_VOICES,
  },
  "es-ES": {
    male: ES_MALE_VOICES,
    female: ES_FEMALE_VOICES,
    narrator: ES_NARRATOR_VOICE,
    bestMale: ES_BEST_MALE_VOICES,
    bestFemale: ES_BEST_FEMALE_VOICES,
  },
  "fr-FR": {
    male: FR_MALE_VOICES,
    female: FR_FEMALE_VOICES,
    narrator: FR_NARRATOR_VOICE,
    bestMale: FR_BEST_MALE_VOICES,
    bestFemale: FR_BEST_FEMALE_VOICES,
  },
  "de-DE": {
    male: DE_MALE_VOICES,
    female: DE_FEMALE_VOICES,
    narrator: DE_NARRATOR_VOICE,
    bestMale: DE_BEST_MALE_VOICES,
    bestFemale: DE_BEST_FEMALE_VOICES,
  },
  "en-US": {
    male: US_MALE_VOICES,
    female: US_FEMALE_VOICES,
    narrator: US_NARRATOR_VOICE,
    bestMale: US_BEST_MALE_VOICES,
    bestFemale: US_BEST_FEMALE_VOICES,
  },
};

function localePools(locale: string): LocaleVoicePools {
  return POOLS_BY_LOCALE[locale] ?? POOLS_BY_LOCALE["en-GB"];
}

/** "full" = random across the whole roster; "best" = the curated best pair. */
export type VoiceVariation = "full" | "best";

function parseVoiceList(env: string | undefined, defaults: string[]): string[] {
  if (!env) return defaults;
  const ids = env
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return ids.length > 0 ? ids : defaults;
}

function genderBucket(role: string): "male" | "female" | "narrator" {
  const lower = role.toLowerCase();
  // Female FIRST and with word boundaries — otherwise "woman" matches the "man"
  // substring and every woman is mis-bucketed as male. Word boundaries also stop
  // neutral roles like "manager" (contains "man") from being read as male.
  // Female FIRST (so "woman"/"señora"/"femme"/"frau" never fall to the male
  // substring). English + Spanish + French + German gender words — DELE/DELF/
  // Goethe roles ("una locutora", "une présentatrice", "eine Moderatorin") carry
  // no English term, so without the per-language sets every non-English speaker
  // bucketed to narrator. German -in agent nouns are female-only; their male
  // bare forms that collide with gender-neutral English words (moderator,
  // interviewer, student) are deliberately left out so English roles keep
  // bucketing to narrator.
  if (
    /\b(woman|women|female|girl|lady|ladies|mother|mum|mom|wife|daughter|sister|aunt|grandmother|granny|mrs|ms|miss|she|her|mujer|mujeres|señora|señorita|chica|niña|madre|hija|hermana|abuela|locutora|presentadora|entrevistadora|profesora|narradora|ella|femme|femmes|dame|fille|mère|soeur|sœur|présentatrice|animatrice|narratrice|madame|elle|frau|frauen|mädchen|mutter|tochter|schwester|tante|oma|großmutter|moderatorin|sprecherin|lehrerin|erzählerin|kollegin|ärztin|studentin)\b/.test(
      lower,
    )
  ) {
    return "female";
  }
  if (
    /\b(man|men|male|boy|guy|gentleman|father|dad|husband|son|brother|uncle|grandfather|grandad|mr|he|him|his|hombre|señor|chico|niño|padre|hijo|hermano|abuelo|locutor|presentador|entrevistador|profesor|narrador|homme|hommes|monsieur|garçon|père|fils|frère|présentateur|animateur|narrateur|il|mann|männer|herr|junge|vater|sohn|bruder|onkel|opa|großvater|sprecher|lehrer|erzähler|kollege|arzt)\b/.test(
      lower,
    )
  ) {
    return "male";
  }
  return "narrator";
}

interface Speaker {
  id: string;
  role: string;
}

/**
 * Deterministically assign a distinct en-GB Azure voice to each speaker.
 * Two speakers in the same extract with the same gender get different voices
 * (round-robin within the gender pool, by their index among same-gender speakers).
 * Legacy fallback for exercises generated before voice baking existed.
 */
export function voiceForSpeaker(speaker: Speaker, extractSpeakers: Speaker[]): string {
  const malePool = parseVoiceList(process.env.AZURE_VOICE_MALE, DEFAULT_MALE_VOICES);
  const femalePool = parseVoiceList(process.env.AZURE_VOICE_FEMALE, DEFAULT_FEMALE_VOICES);
  const narratorVoice = process.env.AZURE_VOICE_NARRATOR ?? DEFAULT_NARRATOR_VOICE;

  const bucket = genderBucket(speaker.role);
  if (bucket === "narrator") return narratorVoice;

  const pool = bucket === "male" ? malePool : femalePool;

  // Index of this speaker among same-bucket speakers in the extract
  const sameBucket = extractSpeakers.filter((s) => genderBucket(s.role) === bucket);
  const positionInBucket = sameBucket.findIndex((s) => s.id === speaker.id);
  const index = positionInBucket >= 0 ? positionInBucket : 0;

  return pool[index % pool.length];
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

interface AssignableSpeaker {
  id: string;
  role: string;
}

interface AssignableExtract<S extends AssignableSpeaker> {
  speakers: S[];
}

/**
 * Resolve the per-gender voice pools for an assignment pass.
 * - "full" (default): the full live Azure roster (random max variation), falling
 *   back to the full env/default roster when the API is unavailable.
 * - "best": the curated 2-per-gender best shortlist (Part 4 interview), no API
 *   call needed — the shortlist is fixed.
 */
async function resolvePools(
  variation: VoiceVariation,
  locale: string,
): Promise<Record<"male" | "female" | "narrator", string[]>> {
  const lp = localePools(locale);
  // The AZURE_VOICE_* env overrides are historically en-GB-scoped — apply them
  // ONLY for the default locale so an en-GB override can't leak into es-ES voices.
  const isDefaultLocale = locale === "en-GB";
  const narratorId = isDefaultLocale
    ? (process.env.AZURE_VOICE_NARRATOR ?? lp.narrator)
    : lp.narrator;
  const narrator = shuffle([narratorId]);

  if (variation === "best") {
    return {
      male: shuffle(
        isDefaultLocale
          ? parseVoiceList(process.env.AZURE_VOICE_BEST_MALE, lp.bestMale)
          : lp.bestMale,
      ),
      female: shuffle(
        isDefaultLocale
          ? parseVoiceList(process.env.AZURE_VOICE_BEST_FEMALE, lp.bestFemale)
          : lp.bestFemale,
      ),
      narrator,
    };
  }

  const fetched = await fetchVoicePools(locale);
  return {
    male: shuffle(
      fetched?.male.length
        ? fetched.male
        : isDefaultLocale
          ? parseVoiceList(process.env.AZURE_VOICE_MALE, lp.male)
          : lp.male,
    ),
    female: shuffle(
      fetched?.female.length
        ? fetched.female
        : isDefaultLocale
          ? parseVoiceList(process.env.AZURE_VOICE_FEMALE, lp.female)
          : lp.female,
    ),
    narrator: fetched?.narrator.length ? shuffle(fetched.narrator) : narrator,
  };
}

/**
 * Bake a distinct British voice onto every speaker in the exercise.
 *
 * `variation: "full"` (default) shuffles the full en-GB roster fresh per exercise
 * and assigns with a global per-gender cursor, so as many distinct voices as
 * possible are used across the extracts — this is what gives listening its random
 * voice variety. `variation: "best"` draws from the curated best-fitted shortlist
 * instead, for the Part 4 interview. Either way, two same-gender speakers in one
 * extract always get different voices when the pool is large enough. The chosen
 * voiceId is stored on the exercise, so the content-addressed audio cache stays
 * stable on replay.
 */
export async function assignBritishVoices<
  S extends AssignableSpeaker,
  E extends AssignableExtract<S>,
>(
  extracts: E[],
  opts?: { variation?: VoiceVariation; locale?: string },
): Promise<(E & { speakers: (S & { voiceId: string })[] })[]> {
  const pools = await resolvePools(opts?.variation ?? "full", opts?.locale ?? "en-GB");

  const cursor: Record<"male" | "female" | "narrator", number> = {
    male: 0,
    female: 0,
    narrator: 0,
  };

  // Union of every pool voice, used as a cross-bucket fallback so two speakers in
  // one extract can NEVER share a voice — even when they bucket to the same tiny
  // pool. The common case this fixes: an interview whose two roles ("interviewer",
  // a name) both bucket to "narrator", whose pool may hold a single voice.
  const allVoices = [...new Set([...pools.male, ...pools.female, ...pools.narrator])];

  return extracts.map((extract) => {
    const usedInExtract = new Set<string>();
    const speakers = extract.speakers.map((speaker) => {
      const bucket = genderBucket(speaker.role);
      const pool = pools[bucket];

      // Prefer an unused voice from the speaker's own gender pool.
      let voiceId: string | undefined;
      for (let k = 0; k < pool.length; k += 1) {
        const candidate = pool[cursor[bucket] % pool.length];
        cursor[bucket] += 1;
        if (!usedInExtract.has(candidate)) {
          voiceId = candidate;
          break;
        }
      }
      // Gender pool exhausted (more same-bucket speakers than it has voices) →
      // borrow any still-unused voice from the full roster to stay distinct.
      if (!voiceId) voiceId = allVoices.find((v) => !usedInExtract.has(v));
      // Last resort: more speakers than total distinct voices available.
      if (!voiceId) voiceId = pool[0] ?? allVoices[0] ?? DEFAULT_NARRATOR_VOICE;

      usedInExtract.add(voiceId);
      return { ...speaker, voiceId };
    });

    return { ...extract, speakers };
  });
}
