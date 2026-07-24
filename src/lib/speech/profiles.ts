export const SPEECH_PIPELINE_VERSION = "openrouter-speech-v7-2026-07-24";
export const SPEECH_OUTPUT_FORMAT = "mp3";

export const SPEECH_LOCALES = ["en-GB", "en-US", "es-ES", "fr-FR", "de-DE"] as const;
export type SpeechLocale = (typeof SPEECH_LOCALES)[number];

export const SPEECH_CONTENT_TYPES = [
  "vocabulary",
  "sentence",
  "article",
  "listening",
  "speaking_prompt",
  "speaking_peer",
  "shadowing",
] as const;
export type SpeechContentType = (typeof SPEECH_CONTENT_TYPES)[number];
export type SpeechGender = "female" | "male";

export interface SpeechVoice {
  id: string;
  model: string;
  provider: "deepgram" | "kokoro" | "xai" | "mai";
  locale: SpeechLocale | "multi";
  gender: SpeechGender;
}

const VOICES = [
  { id: "aura-2-pandora-en", model: "deepgram/aura-2", provider: "deepgram", locale: "en-GB", gender: "female" },
  { id: "aura-2-draco-en", model: "deepgram/aura-2", provider: "deepgram", locale: "en-GB", gender: "male" },
  { id: "bf_emma", model: "hexgrad/kokoro-82m", provider: "kokoro", locale: "en-GB", gender: "female" },
  { id: "bf_lily", model: "hexgrad/kokoro-82m", provider: "kokoro", locale: "en-GB", gender: "female" },
  { id: "bm_daniel", model: "hexgrad/kokoro-82m", provider: "kokoro", locale: "en-GB", gender: "male" },
  { id: "bm_fable", model: "hexgrad/kokoro-82m", provider: "kokoro", locale: "en-GB", gender: "male" },
  { id: "bm_george", model: "hexgrad/kokoro-82m", provider: "kokoro", locale: "en-GB", gender: "male" },
  { id: "aura-2-thalia-en", model: "deepgram/aura-2", provider: "deepgram", locale: "en-US", gender: "female" },
  { id: "aura-2-arcas-en", model: "deepgram/aura-2", provider: "deepgram", locale: "en-US", gender: "male" },
  { id: "aura-2-diana-es", model: "deepgram/aura-2", provider: "deepgram", locale: "es-ES", gender: "female" },
  { id: "aura-2-alvaro-es", model: "deepgram/aura-2", provider: "deepgram", locale: "es-ES", gender: "male" },
  { id: "aura-2-agathe-fr", model: "deepgram/aura-2", provider: "deepgram", locale: "fr-FR", gender: "female" },
  { id: "aura-2-hector-fr", model: "deepgram/aura-2", provider: "deepgram", locale: "fr-FR", gender: "male" },
  { id: "aura-2-elara-de", model: "deepgram/aura-2", provider: "deepgram", locale: "de-DE", gender: "female" },
  { id: "aura-2-fabian-de", model: "deepgram/aura-2", provider: "deepgram", locale: "de-DE", gender: "male" },
  { id: "en-US-Harper:MAI-Voice-2", model: "microsoft/mai-voice-2", provider: "mai", locale: "en-US", gender: "female" },
  { id: "en-US-Ethan:MAI-Voice-2", model: "microsoft/mai-voice-2", provider: "mai", locale: "en-US", gender: "male" },
  { id: "es-ES-Marta:MAI-Voice-2", model: "microsoft/mai-voice-2", provider: "mai", locale: "es-ES", gender: "female" },
  { id: "fr-FR-Soleil:MAI-Voice-2", model: "microsoft/mai-voice-2", provider: "mai", locale: "fr-FR", gender: "female" },
  { id: "fr-FR-Marc:MAI-Voice-2", model: "microsoft/mai-voice-2", provider: "mai", locale: "fr-FR", gender: "male" },
  { id: "de-DE-Mia:MAI-Voice-2", model: "microsoft/mai-voice-2", provider: "mai", locale: "de-DE", gender: "female" },
  { id: "de-DE-Klaus:MAI-Voice-2", model: "microsoft/mai-voice-2", provider: "mai", locale: "de-DE", gender: "male" },
  { id: "eve", model: "x-ai/grok-voice-tts-1.0", provider: "xai", locale: "multi", gender: "female" },
  { id: "ara", model: "x-ai/grok-voice-tts-1.0", provider: "xai", locale: "multi", gender: "female" },
  { id: "rex", model: "x-ai/grok-voice-tts-1.0", provider: "xai", locale: "multi", gender: "male" },
  { id: "leo", model: "x-ai/grok-voice-tts-1.0", provider: "xai", locale: "multi", gender: "male" },
] as const satisfies readonly SpeechVoice[];

const VOICE_BY_ID = new Map<string, SpeechVoice>(VOICES.map((voice) => [voice.id, voice]));

const LISTENING_POOLS: Record<SpeechLocale, Record<SpeechGender, readonly string[]>> = {
  "en-GB": {
    female: ["bf_emma", "bf_lily", "aura-2-pandora-en"],
    male: ["bm_daniel", "bm_fable", "aura-2-draco-en"],
  },
  "en-US": { female: ["eve", "ara"], male: ["rex", "leo"] },
  "es-ES": { female: ["eve", "ara"], male: ["rex", "leo"] },
  "fr-FR": {
    female: ["fr-FR-Soleil:MAI-Voice-2", "eve"],
    male: ["fr-FR-Marc:MAI-Voice-2", "rex"],
  },
  "de-DE": {
    female: ["de-DE-Mia:MAI-Voice-2", "eve"],
    male: ["de-DE-Klaus:MAI-Voice-2", "leo"],
  },
};

const PROVIDER_FALLBACKS: Record<SpeechLocale, Record<SpeechGender, readonly string[]>> = {
  "en-GB": {
    female: ["aura-2-pandora-en", "eve"],
    male: ["aura-2-draco-en", "rex"],
  },
  "en-US": {
    female: ["en-US-Harper:MAI-Voice-2", "aura-2-thalia-en"],
    male: ["en-US-Ethan:MAI-Voice-2", "aura-2-arcas-en"],
  },
  "es-ES": {
    female: ["es-ES-Marta:MAI-Voice-2", "aura-2-diana-es"],
    male: ["aura-2-alvaro-es", "rex"],
  },
  "fr-FR": {
    female: ["eve", "aura-2-agathe-fr"],
    male: ["rex", "aura-2-hector-fr"],
  },
  "de-DE": {
    female: ["eve", "aura-2-elara-de"],
    male: ["leo", "aura-2-fabian-de"],
  },
};

const NARRATORS: Record<SpeechLocale, Record<Exclude<SpeechContentType, "listening">, string>> = {
  "en-GB": {
    vocabulary: "bf_emma",
    sentence: "bf_emma",
    article: "bf_emma",
    speaking_prompt: "bf_emma",
    speaking_peer: "bf_emma",
    shadowing: "bf_emma",
  },
  "en-US": {
    vocabulary: "en-US-Harper:MAI-Voice-2",
    sentence: "en-US-Harper:MAI-Voice-2",
    article: "en-US-Harper:MAI-Voice-2",
    speaking_prompt: "eve",
    speaking_peer: "eve",
    shadowing: "eve",
  },
  "es-ES": {
    vocabulary: "es-ES-Marta:MAI-Voice-2",
    sentence: "es-ES-Marta:MAI-Voice-2",
    article: "es-ES-Marta:MAI-Voice-2",
    speaking_prompt: "es-ES-Marta:MAI-Voice-2",
    speaking_peer: "es-ES-Marta:MAI-Voice-2",
    shadowing: "eve",
  },
  "fr-FR": {
    vocabulary: "fr-FR-Soleil:MAI-Voice-2",
    sentence: "fr-FR-Soleil:MAI-Voice-2",
    article: "fr-FR-Soleil:MAI-Voice-2",
    speaking_prompt: "fr-FR-Soleil:MAI-Voice-2",
    speaking_peer: "fr-FR-Soleil:MAI-Voice-2",
    shadowing: "fr-FR-Soleil:MAI-Voice-2",
  },
  "de-DE": {
    vocabulary: "de-DE-Klaus:MAI-Voice-2",
    sentence: "de-DE-Klaus:MAI-Voice-2",
    article: "de-DE-Klaus:MAI-Voice-2",
    speaking_prompt: "de-DE-Mia:MAI-Voice-2",
    speaking_peer: "de-DE-Mia:MAI-Voice-2",
    shadowing: "de-DE-Mia:MAI-Voice-2",
  },
};

const SPEED_BY_CONTENT: Record<SpeechContentType, number> = {
  vocabulary: 0.88,
  sentence: 0.98,
  article: 0.97,
  listening: 1,
  speaking_prompt: 0.98,
  speaking_peer: 1,
  shadowing: 0.92,
};

const LEGACY_MALE_VOICE =
  /(ollie|ryan|alfie|thomas|alvaro|arnau|dario|teo|remy|henri|alain|claude|florian|conrad|killian|kasper|andrew|brian|guy|davis)/i;
const LEGACY_FEMALE_VOICE =
  /(ada|sonia|libby|hollie|ximena|elvira|abril|estrella|vivienne|denise|eloise|coralie|seraphina|katja|amala|tanja|ava|emma|jenny|aria)/i;

export function normalizeSpeechLocale(value?: string | null): SpeechLocale {
  const normalized = value?.trim().toLowerCase();
  if (normalized === "en-us" || normalized === "us" || normalized === "toefl") return "en-US";
  if (normalized === "es" || normalized === "es-es") return "es-ES";
  if (normalized === "fr" || normalized === "fr-fr") return "fr-FR";
  if (normalized === "de" || normalized === "de-de") return "de-DE";
  return "en-GB";
}

export function localeFromVoiceId(voiceId?: string | null): SpeechLocale | null {
  if (!voiceId) return null;
  const known = VOICE_BY_ID.get(voiceId);
  if (known?.locale && known.locale !== "multi") return known.locale;
  const match = /^([a-z]{2}-[A-Z]{2})-/.exec(voiceId);
  return match ? normalizeSpeechLocale(match[1]) : null;
}

export function genderFromVoiceId(voiceId?: string | null): SpeechGender {
  if (!voiceId) return "female";
  const known = VOICE_BY_ID.get(voiceId);
  if (known) return known.gender;
  if (LEGACY_MALE_VOICE.test(voiceId)) return "male";
  if (LEGACY_FEMALE_VOICE.test(voiceId)) return "female";
  return "female";
}

export function listeningVoicePool(locale: string, gender: SpeechGender): readonly string[] {
  return LISTENING_POOLS[normalizeSpeechLocale(locale)][gender];
}

export function voiceForContent(
  locale: string,
  contentType: SpeechContentType,
  gender: SpeechGender = "female",
): string {
  const normalizedLocale = normalizeSpeechLocale(locale);
  if (contentType === "listening") return LISTENING_POOLS[normalizedLocale][gender][0];
  return NARRATORS[normalizedLocale][contentType];
}

function expandCommonAbbreviations(text: string, locale: SpeechLocale): string {
  const replacements: Record<SpeechLocale, Array<[RegExp, string]>> = {
    "en-GB": [
      [/\bDr\.(?=\s|$)/g, "Doctor"],
      [/\bMr\.(?=\s|$)/g, "Mister"],
      [/\bMrs\.(?=\s|$)/g, "Missus"],
      [/\be\.g\.(?=\s|$)/gi, "for example"],
    ],
    "en-US": [
      [/\bDr\.(?=\s|$)/g, "Doctor"],
      [/\bMr\.(?=\s|$)/g, "Mister"],
      [/\bMrs\.(?=\s|$)/g, "Missus"],
      [/\be\.g\.(?=\s|$)/gi, "for example"],
    ],
    "es-ES": [[/\bDr\.(?=\s|$)/g, "Doctor"]],
    "fr-FR": [[/\bDr\.(?=\s|$)/g, "Docteur"]],
    "de-DE": [[/\bDr\.(?=\s|$)/g, "Doktor"]],
  };
  return replacements[locale].reduce((current, [pattern, value]) => current.replace(pattern, value), text);
}

const SPOKEN_AS_WORD = new Set(["NASA", "NATO", "UNESCO", "UNICEF", "COVID"]);

function expandInitialisms(text: string): string {
  return text.replace(
    /(^|[^\p{L}])([A-Z]{2,6})(?!\p{L})/gu,
    (_match, prefix: string, value: string) =>
      `${prefix}${SPOKEN_AS_WORD.has(value) ? value : [...value].join(" ")}`,
  );
}

function spokenMoney(
  whole: string,
  fraction: string | undefined,
  unit: string,
  fractionalUnit: string,
  joiner: string,
  groupingPattern: RegExp,
): string {
  const integer = whole.replace(groupingPattern, "").replace(/^0+(?=\d)/, "") || "0";
  const cents = fraction?.padEnd(2, "0").slice(0, 2);
  return cents && Number(cents) > 0
    ? `${integer} ${unit} ${joiner} ${cents} ${fractionalUnit}`
    : `${integer} ${unit}`;
}

function expandMoney(text: string, locale: SpeechLocale): string {
  if (locale === "en-GB" || locale === "en-US") {
    let result = text.replace(
      /£\s*(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{1,2}))?/g,
      (_match, whole: string, fraction: string | undefined) =>
        spokenMoney(whole, fraction, "pounds", "pence", "and", /,/g),
    );
    result = result.replace(
      /\$\s*(\d{1,3}(?:,\d{3})*|\d+)(?:\.(\d{1,2}))?/g,
      (_match, whole: string, fraction: string | undefined) =>
        spokenMoney(whole, fraction, "dollars", "cents", "and", /,/g),
    );
    return result;
  }

  const words = {
    "es-ES": { unit: "euros", fractionalUnit: "céntimos", joiner: "con" },
    "fr-FR": { unit: "euros", fractionalUnit: "centimes", joiner: "et" },
    "de-DE": { unit: "Euro", fractionalUnit: "Cent", joiner: "und" },
  }[locale];
  const amount = "(\\d{1,3}(?:[.\\s]\\d{3})*|\\d+)(?:,(\\d{1,2}))?";
  const currencyWord = locale === "de-DE" ? "Euro" : "euros?";
  const format = (_match: string, whole: string, fraction: string | undefined) =>
    spokenMoney(whole, fraction, words.unit, words.fractionalUnit, words.joiner, /[.\s]/g);
  return text
    .replace(new RegExp(`€\\s*${amount}`, "gi"), format)
    .replace(new RegExp(`${amount}\\s*(?:€|${currencyWord}\\b)`, "gi"), format);
}

function expandSymbols(text: string, locale: SpeechLocale): string {
  const percent: Record<SpeechLocale, string> = {
    "en-GB": "percent",
    "en-US": "percent",
    "es-ES": "por ciento",
    "fr-FR": "pour cent",
    "de-DE": "Prozent",
  };
  return expandMoney(text, locale).replace(/(\d(?:[\d.,\s]*\d)?)\s*%/g, `$1 ${percent[locale]}`);
}

export function normalizeSpeechText(
  input: string,
  locale: string,
  contentType: SpeechContentType,
): string {
  const resolvedLocale = normalizeSpeechLocale(locale);
  let text = input
    .normalize("NFC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, " ")
    .replace(/\u00A0/g, " ")
    .replace(/\.{3,}/g, "…")
    .replace(/\s*[–—]\s*/g, " — ")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, " ")
    .trim();
  text = expandCommonAbbreviations(text, resolvedLocale);
  text = expandInitialisms(text);
  text = expandSymbols(text, resolvedLocale).replace(/\s+/g, " ").trim();
  if (
    resolvedLocale === "en-GB" &&
    (contentType === "speaking_prompt" || contentType === "speaking_peer")
  ) {
    text = text.replace(/\(\s*Why\?\s*\/\s*Why not\?\s*\)/gi, "Why, or why not?");
  }
  if (contentType === "vocabulary") {
    text = text.replace(/^[“”"]+|[“”"]+$/g, "").trim();
  }

  if (text && !/[.!?…]["'’”)]*$/.test(text)) {
    text += ".";
  }
  return text;
}

export interface SpeechPlan {
  model: string;
  voice: string;
  provider: SpeechVoice["provider"];
  locale: SpeechLocale;
  gender: SpeechGender;
  contentType: SpeechContentType;
  speed: number;
  text: string;
  cacheIdentity: string;
}

export function resolveSpeechPlan({
  text,
  voiceId,
  locale,
  contentType,
}: {
  text: string;
  voiceId?: string | null;
  locale?: string | null;
  contentType: SpeechContentType;
}): SpeechPlan {
  const resolvedLocale = normalizeSpeechLocale(locale ?? localeFromVoiceId(voiceId));
  const gender = genderFromVoiceId(voiceId);
  const selectedId = VOICE_BY_ID.has(voiceId ?? "")
    ? (voiceId as string)
    : voiceForContent(resolvedLocale, contentType, gender);
  const selected = VOICE_BY_ID.get(selectedId);
  if (!selected) throw new Error(`Unsupported speech voice: ${selectedId}`);
  const normalizedText = normalizeSpeechText(text, resolvedLocale, contentType);
  const speed = SPEED_BY_CONTENT[contentType];
  const cacheIdentity = [
    SPEECH_PIPELINE_VERSION,
    selected.model,
    selected.id,
    resolvedLocale,
    contentType,
    speed.toFixed(2),
    SPEECH_OUTPUT_FORMAT,
    normalizedText,
  ].join("\u001F");
  return {
    model: selected.model,
    voice: selected.id,
    provider: selected.provider,
    locale: resolvedLocale,
    gender: selected.gender,
    contentType,
    speed,
    text: normalizedText,
    cacheIdentity,
  };
}

export function fallbackVoiceIds(plan: SpeechPlan): string[] {
  const candidates = [
    ...LISTENING_POOLS[plan.locale][plan.gender],
    ...PROVIDER_FALLBACKS[plan.locale][plan.gender],
  ];
  const xaiFallback = plan.gender === "female" ? "eve" : "rex";
  candidates.push(xaiFallback);
  const unique = [...new Set(candidates)].filter((voiceId) => voiceId !== plan.voice);
  const seenModels = new Set([plan.model]);
  const distinctProviders: string[] = [];
  const repeatedProviders: string[] = [];
  for (const voiceId of unique) {
    const model = VOICE_BY_ID.get(voiceId)?.model;
    if (model && !seenModels.has(model)) {
      seenModels.add(model);
      distinctProviders.push(voiceId);
    } else {
      repeatedProviders.push(voiceId);
    }
  }
  return [...distinctProviders, ...repeatedProviders];
}
