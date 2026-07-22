import {
  listeningVoicePool,
  normalizeSpeechLocale,
  voiceForContent,
  type SpeechGender,
} from "@/lib/speech/profiles";

/** "full" randomizes the benchmarked pair; "best" keeps the top voice first. */
export type VoiceVariation = "full" | "best";

function genderBucket(role: string): SpeechGender | "narrator" {
  const lower = role.toLowerCase();

  // Check female terms first because "woman" contains "man". The multilingual
  // role vocabulary keeps generated DELE, DELF, and Goethe speakers in the
  // correct pool even when their role is not described in English.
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
 * Recover a deterministic locale-correct voice for legacy exercises that did
 * not bake a voice id into each speaker at generation time.
 */
export function voiceForSpeaker(
  speaker: Speaker,
  extractSpeakers: Speaker[],
  locale = "en-GB",
): string {
  const normalizedLocale = normalizeSpeechLocale(locale);
  const bucket = genderBucket(speaker.role);
  const pool =
    bucket === "narrator"
      ? [
          ...listeningVoicePool(normalizedLocale, "female"),
          ...listeningVoicePool(normalizedLocale, "male"),
        ]
      : [...listeningVoicePool(normalizedLocale, bucket)];

  const sameBucket = extractSpeakers.filter((candidate) => genderBucket(candidate.role) === bucket);
  const position = sameBucket.findIndex((candidate) => candidate.id === speaker.id);
  return pool[(position >= 0 ? position : 0) % pool.length];
}

function shuffle<T>(values: readonly T[]): T[] {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

interface AssignableSpeaker {
  id: string;
  role: string;
}

interface AssignableExtract<S extends AssignableSpeaker> {
  speakers: S[];
}

function resolvePools(
  variation: VoiceVariation,
  locale: string,
): Record<SpeechGender | "narrator", string[]> {
  const normalizedLocale = normalizeSpeechLocale(locale);
  const male = listeningVoicePool(normalizedLocale, "male");
  const female = listeningVoicePool(normalizedLocale, "female");
  const order = (values: readonly string[]) => (variation === "full" ? shuffle(values) : [...values]);

  return {
    male: order(male),
    female: order(female),
    narrator: order([
      voiceForContent(normalizedLocale, "listening", "female"),
      voiceForContent(normalizedLocale, "listening", "male"),
    ]),
  };
}

/**
 * Bake benchmarked locale-specific voices onto generated listening speakers.
 * The assignment rotates globally and avoids duplicate voices inside an extract.
 */
export async function assignBritishVoices<
  S extends AssignableSpeaker,
  E extends AssignableExtract<S>,
>(
  extracts: E[],
  opts?: { variation?: VoiceVariation; locale?: string },
): Promise<(E & { speakers: (S & { voiceId: string })[] })[]> {
  const pools = resolvePools(opts?.variation ?? "full", opts?.locale ?? "en-GB");
  const cursor: Record<SpeechGender | "narrator", number> = {
    male: 0,
    female: 0,
    narrator: 0,
  };
  const allVoices = [...new Set([...pools.male, ...pools.female, ...pools.narrator])];

  return extracts.map((extract) => {
    const usedInExtract = new Set<string>();
    const speakers = extract.speakers.map((speaker) => {
      const bucket = genderBucket(speaker.role);
      const pool = pools[bucket];
      let voiceId: string | undefined;

      for (let offset = 0; offset < pool.length; offset += 1) {
        const candidate = pool[cursor[bucket] % pool.length];
        cursor[bucket] += 1;
        if (!usedInExtract.has(candidate)) {
          voiceId = candidate;
          break;
        }
      }

      voiceId ??= allVoices.find((candidate) => !usedInExtract.has(candidate));
      voiceId ??= pool[0] ?? voiceForContent(opts?.locale ?? "en-GB", "listening", "female");
      usedInExtract.add(voiceId);
      return { ...speaker, voiceId };
    });

    return { ...extract, speakers };
  });
}
