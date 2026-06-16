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
  if (/man|male|boy|father|mr\b/.test(lower)) return "male";
  if (/woman|female|girl|mother|ms\b|mrs\b/.test(lower)) return "female";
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
