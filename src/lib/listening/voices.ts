import { fetchBritishVoicePools } from "@/lib/elevenlabs/voiceLibrary";

// Default en-GB voice IDs — verify with ElevenLabs GET /v1/voices before deploying.
// Each env var accepts comma-separated IDs (e.g. "id1,id2") to extend the pool.
// Having 2+ IDs per gender allows two same-gender speakers to use distinct voices.

// George (British male, conversational), Callum (British male)
const DEFAULT_MALE_VOICES = ["JBFqnCBsd6RMkjVDRZzb", "N2lVS1w4EtoT3dr4eOWO"];
// Charlotte (British female, expressive), Alice (British female)
const DEFAULT_FEMALE_VOICES = ["XB0fDUnXU5powFXDhCwa", "Xb7hH8MSUJpSbSDYk0k2"];
// Lily (British female, calm narrator)
const DEFAULT_NARRATOR_VOICE = "pFZP5JQG7iQjIQuC4Bku";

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
  if (
    /\b(woman|women|female|girl|lady|ladies|mother|mum|mom|wife|daughter|sister|aunt|grandmother|granny|mrs|ms|miss|she|her)\b/.test(
      lower,
    )
  ) {
    return "female";
  }
  if (
    /\b(man|men|male|boy|guy|gentleman|father|dad|husband|son|brother|uncle|grandfather|grandad|mr|he|him|his)\b/.test(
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
 * Deterministically assign a distinct en-GB ElevenLabs voice to each speaker.
 * Two speakers in the same extract with the same gender get different voices
 * (round-robin within the gender pool, by their index among same-gender speakers).
 */
export function voiceForSpeaker(speaker: Speaker, extractSpeakers: Speaker[]): string {
  const malePool = parseVoiceList(process.env.ELEVENLABS_VOICE_MALE, DEFAULT_MALE_VOICES);
  const femalePool = parseVoiceList(process.env.ELEVENLABS_VOICE_FEMALE, DEFAULT_FEMALE_VOICES);
  const narratorVoice =
    process.env.ELEVENLABS_VOICE_NARRATOR ?? DEFAULT_NARRATOR_VOICE;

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
 * Bake a random distinct British voice onto every speaker in the exercise.
 *
 * Pulls all British voices from the ElevenLabs account (falling back to the
 * env/default pools when the API is unavailable), shuffles them fresh per
 * exercise for cross-exercise variety, then assigns with a global cursor per
 * gender so as many distinct voices as possible are used across the 8 extracts.
 * Two same-gender speakers within one extract always get different voices when
 * the pool is large enough. The chosen voiceId is stored on the exercise, so the
 * content-addressed audio cache stays stable on replay.
 */
export async function assignBritishVoices<S extends AssignableSpeaker, E extends AssignableExtract<S>>(
  extracts: E[],
): Promise<(E & { speakers: (S & { voiceId: string })[] })[]> {
  const fetched = await fetchBritishVoicePools();

  const pools: Record<"male" | "female" | "narrator", string[]> = {
    male: shuffle(
      fetched?.male.length
        ? fetched.male
        : parseVoiceList(process.env.ELEVENLABS_VOICE_MALE, DEFAULT_MALE_VOICES),
    ),
    female: shuffle(
      fetched?.female.length
        ? fetched.female
        : parseVoiceList(process.env.ELEVENLABS_VOICE_FEMALE, DEFAULT_FEMALE_VOICES),
    ),
    narrator: shuffle(
      fetched?.narrator.length
        ? fetched.narrator
        : [process.env.ELEVENLABS_VOICE_NARRATOR ?? DEFAULT_NARRATOR_VOICE],
    ),
  };

  const cursor: Record<"male" | "female" | "narrator", number> = {
    male: 0,
    female: 0,
    narrator: 0,
  };

  return extracts.map((extract) => {
    const usedInExtract = new Set<string>();
    const speakers = extract.speakers.map((speaker) => {
      const bucket = genderBucket(speaker.role);
      const pool = pools[bucket];

      let voiceId = pool[cursor[bucket] % pool.length];
      cursor[bucket] += 1;
      // If this voice is already used in the extract, advance until we find a
      // distinct one (bounded by pool size — collides only when the pool is tiny).
      let guard = 0;
      while (usedInExtract.has(voiceId) && guard < pool.length) {
        voiceId = pool[cursor[bucket] % pool.length];
        cursor[bucket] += 1;
        guard += 1;
      }
      usedInExtract.add(voiceId);

      return { ...speaker, voiceId };
    });

    return { ...extract, speakers };
  });
}
