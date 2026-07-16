import { z } from "zod";

export const PARTS_OF_SPEECH = [
  "noun",
  "verb",
  "adjective",
  "adverb",
  "pronoun",
  "preposition",
  "conjunction",
  "determiner",
  "interjection",
  "numeral",
  "particle",
] as const;

export type PartOfSpeech = (typeof PARTS_OF_SPEECH)[number];

function normalizePartOfSpeech(raw: unknown): PartOfSpeech | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim().toLowerCase().replace(/[_-]+/g, " ");
  if (!value) return null;
  if (/\b(maybe|possibly|probably|uncertain|unclear|unknown)\b/.test(value)) return null;
  if (value.includes("pronoun")) return "pronoun";
  if (value.includes("proper noun") || value === "noun" || value.endsWith(" noun")) return "noun";
  if (value.includes("verb") || value.includes("participle") || value === "infinitive") return "verb";
  if (value.includes("adjective")) return "adjective";
  if (value.includes("adverb")) return "adverb";
  if (value.includes("preposition")) return "preposition";
  if (value.includes("conjunction")) return "conjunction";
  if (value.includes("determiner") || value === "article") return "determiner";
  if (value.includes("interjection")) return "interjection";
  if (value.includes("numeral") || value === "number") return "numeral";
  if (value.includes("particle")) return "particle";
  return null;
}

const nullableText = z.preprocess(
  (raw) => {
    if (typeof raw !== "string" || !raw.trim()) return null;
    const value = raw.trim();
    return /^(null|n\/?a|not available|unknown|unclear|uncertain)$/i.test(value) ? null : value;
  },
  z.string().max(120).nullable(),
);

const partOfSpeechSchema = z.preprocess(
  normalizePartOfSpeech,
  z.enum(PARTS_OF_SPEECH).nullable(),
);

export const grammaticalMetadataSchema = z.object({
  partOfSpeech: partOfSpeechSchema,
  lemma: nullableText,
  infinitive: nullableText,
  tense: nullableText,
  person: nullableText,
  article: nullableText,
  gender: nullableText,
  plural: nullableText,
});

export type GrammaticalMetadata = z.infer<typeof grammaticalMetadataSchema>;

export const EMPTY_GRAMMATICAL_METADATA: GrammaticalMetadata = {
  partOfSpeech: null,
  lemma: null,
  infinitive: null,
  tense: null,
  person: null,
  article: null,
  gender: null,
  plural: null,
};

export interface WordEntry {
  gloss: string;
  grammar: GrammaticalMetadata;
  /** Kept only so old article-cache entries remain readable. New entries use
   * the original sentence context instead of generating a second example. */
  example?: string;
}

function isEnglishLanguage(language?: string): boolean {
  if (!language) return false;
  const normalized = language.trim().toLowerCase();
  return normalized === "en" || normalized === "english" || normalized.startsWith("en-");
}

function record(raw: unknown): Record<string, unknown> {
  return raw && typeof raw === "object" && !Array.isArray(raw)
    ? (raw as Record<string, unknown>)
    : {};
}

/** Converts model output, old article-cache entries, and existing database
 * JSON into one null-safe shape. Unknown values are discarded, never guessed. */
export function normalizeGrammaticalMetadata(
  raw: unknown,
  sourceLanguage?: string,
): GrammaticalMetadata {
  const value = record(raw);
  const grammar = grammaticalMetadataSchema.parse({
    partOfSpeech: value.partOfSpeech ?? value.part_of_speech ?? value.pos,
    lemma: value.lemma ?? value.dictionaryForm ?? value.dictionary_form,
    infinitive: value.infinitive ?? value.verbInfinitive ?? value.verb_infinitive,
    tense: value.tense,
    person: value.person,
    article: value.article,
    gender: value.gender,
    plural: value.plural ?? value.pluralForm ?? value.plural_form,
  });
  // English nouns do not have grammatical gender. Reject model answers such
  // as "neuter" instead of presenting semantic gender as a grammar fact.
  if (isEnglishLanguage(sourceLanguage) && grammar.partOfSpeech === "noun") {
    grammar.gender = null;
  }
  return grammar;
}

export function normalizeWordEntry(raw: unknown, sourceLanguage?: string): WordEntry | null {
  const value = record(raw);
  const gloss = typeof value.gloss === "string" ? value.gloss.trim().slice(0, 200) : "";
  if (!gloss) return null;
  const grammarSource = Object.keys(record(value.grammar)).length > 0 ? value.grammar : value;
  const example = typeof value.example === "string" && value.example.trim()
    ? value.example.trim().slice(0, 500)
    : undefined;
  return {
    gloss,
    grammar: normalizeGrammaticalMetadata(grammarSource, sourceLanguage),
    ...(example ? { example } : {}),
  };
}

export function hasGrammaticalMetadata(value: GrammaticalMetadata): boolean {
  return Object.values(value).some((field) => field !== null);
}

export type GrammaticalDetailKey =
  | "partOfSpeech"
  | "lemma"
  | "infinitive"
  | "tense"
  | "person"
  | "article"
  | "gender"
  | "plural";

/** The exact grammar fields each shared UI surface renders. Core fields are
 * always present; verb and noun morphology appears only for the contextual POS. */
export function grammaticalDetailFields(
  grammar: GrammaticalMetadata,
): Array<{ key: GrammaticalDetailKey; value: string | null }> {
  const fields: Array<{ key: GrammaticalDetailKey; value: string | null }> = [
    { key: "partOfSpeech", value: grammar.partOfSpeech },
    { key: "lemma", value: grammar.lemma },
  ];
  if (grammar.partOfSpeech === "verb") {
    fields.push(
      { key: "infinitive", value: grammar.infinitive },
      { key: "tense", value: grammar.tense },
      { key: "person", value: grammar.person },
    );
  }
  if (grammar.partOfSpeech === "noun") {
    fields.push(
      { key: "article", value: grammar.article },
      { key: "gender", value: grammar.gender },
      { key: "plural", value: grammar.plural },
    );
  }
  return fields;
}

/** New context-backed values win; null means "no new evidence" and preserves
 * an older known value. */
export function mergeGrammaticalMetadata(
  current: unknown,
  incoming: unknown,
  sourceLanguage?: string,
): GrammaticalMetadata {
  const before = normalizeGrammaticalMetadata(current, sourceLanguage);
  const next = normalizeGrammaticalMetadata(incoming, sourceLanguage);
  return normalizeGrammaticalMetadata({
    partOfSpeech: next.partOfSpeech ?? before.partOfSpeech,
    lemma: next.lemma ?? before.lemma,
    infinitive: next.infinitive ?? before.infinitive,
    tense: next.tense ?? before.tense,
    person: next.person ?? before.person,
    article: next.article ?? before.article,
    gender: next.gender ?? before.gender,
    plural: next.plural ?? before.plural,
  }, sourceLanguage);
}

export function buildWordEntryPrompt({
  word,
  sentence,
  fromLang,
  toLang,
}: {
  word: string;
  sentence: string;
  fromLang: string;
  toLang: string;
}): string {
  const sameLang = fromLang === toLang;
  return [
    `Analyze the ${fromLang} word ${JSON.stringify(word)} AS USED in this complete sentence: ${JSON.stringify(sentence)}.`,
    `Choose the part of speech from the sentence context, not from the isolated word.`,
    sameLang
      ? `Give a short ${toLang} definition for this exact sense.`
      : `Give a short ${toLang} translation for this exact sense and grammatical form.`,
    `Return the ${fromLang} dictionary lemma.`,
    `If it is a verb, return its infinitive and, only when the sentence makes them clear, its tense and grammatical person.`,
    `If it is a noun, return its dictionary article, grammatical gender, and plural only when each fact is relevant to this exact sense in ${fromLang}. For a mass or uncountable use, plural must be null. Never turn semantic or natural gender into grammatical gender; English noun gender must always be null.`,
    `Do not infer uncertain facts. Use JSON null for anything unclear or not relevant.`,
    `Return JSON exactly as {"gloss":"...","grammar":{"partOfSpeech":"noun|verb|adjective|adverb|pronoun|preposition|conjunction|determiner|interjection|numeral|particle|null","lemma":"...|null","infinitive":"...|null","tense":"...|null","person":"...|null","article":"...|null","gender":"...|null","plural":"...|null"}}. Use actual JSON null, not the string "null".`,
  ].join(" ");
}
