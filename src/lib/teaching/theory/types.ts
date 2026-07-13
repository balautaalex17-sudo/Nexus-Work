// Theory Notebook (K6) — a browsable grammar/usage reference for Learn, separate
// from the news feed. Client-safe types (no server imports) so the list, reader,
// and the recast deep-link can all share them.

import type { CefrLevel } from "@/lib/profile/types";
import type { LearnLangCode } from "@/lib/teaching/language";

export type { CefrLevel };

// The grammar topic taxonomy. Stable ids (used in entry ids, the recast deep-link
// map, and `related` cross-links). Labels are display strings. Ids are shared
// across the taxonomy for every taught language; the trailing four (verbs /
// subjunctive / negation / cases) are grammar areas the French and German syllabi
// need that English folds elsewhere — additive, so English keeps its ids and never
// shows the empty non-English topics (availableTopics is language-filtered).
export const THEORY_TOPICS = [
  { id: "tenses", label: "Tenses" },
  { id: "pronouns", label: "Pronouns" },
  { id: "nouns", label: "Nouns" },
  { id: "articles", label: "Articles" },
  { id: "determiners", label: "Determiners" },
  { id: "quantifiers", label: "Quantifiers & determiners" },
  { id: "adjectives", label: "Adjectives" },
  { id: "comparatives", label: "Comparatives & superlatives" },
  { id: "adverbs", label: "Adverbs" },
  { id: "prepositions", label: "Prepositions" },
  { id: "conjunctions", label: "Conjunctions & linking" },
  { id: "questions", label: "Questions & negatives" },
  { id: "conditionals", label: "Conditionals" },
  { id: "modals", label: "Modal verbs" },
  { id: "passive", label: "Passive voice" },
  { id: "reported-speech", label: "Reported speech" },
  { id: "relative-clauses", label: "Relative clauses" },
  { id: "clauses", label: "Clauses & sentence structure" },
  { id: "inversion", label: "Inversion & emphasis" },
  { id: "gerunds-infinitives", label: "Gerunds & infinitives" },
  { id: "word-formation", label: "Word formation" },
  { id: "collocations", label: "Collocations" },
  { id: "phrasal-verbs", label: "Phrasal verbs" },
  { id: "discourse", label: "Discourse & cohesion" },
  { id: "idioms", label: "Idioms & figurative language" },
  { id: "style", label: "Register & style" },
  { id: "verbs", label: "Verbs & conjugation" },
  { id: "subjunctive", label: "Subjunctive" },
  { id: "negation", label: "Negation" },
  { id: "cases", label: "Cases" },
] as const;

export type TheoryTopicId = (typeof THEORY_TOPICS)[number]["id"];

export const THEORY_TOPIC_IDS = THEORY_TOPICS.map((t) => t.id) as readonly TheoryTopicId[];

// French display labels for the topic ids (a French grammar notebook reads as
// French — the same reasoning as keeping DELF rubrics in French). Falls back to the
// English label for any id not listed. Threaded via the optional `lang` arg below.
const FR_TOPIC_LABELS: Record<string, string> = {
  tenses: "Temps verbaux",
  pronouns: "Pronoms",
  nouns: "Noms",
  articles: "Articles",
  determiners: "Déterminants",
  quantifiers: "Quantité & déterminants",
  adjectives: "Adjectifs",
  comparatives: "Comparatif & superlatif",
  adverbs: "Adverbes",
  prepositions: "Prépositions",
  conjunctions: "Conjonctions & liaison",
  questions: "Interrogation",
  conditionals: "Conditionnel & hypothèse",
  modals: "Verbes de modalité",
  passive: "Voix passive",
  "reported-speech": "Discours indirect",
  "relative-clauses": "Propositions relatives",
  clauses: "Structure de la phrase",
  inversion: "Inversion & mise en relief",
  "gerunds-infinitives": "Gérondif & infinitif",
  "word-formation": "Formation des mots",
  collocations: "Collocations",
  "phrasal-verbs": "Verbes à particule",
  discourse: "Connecteurs & cohésion",
  idioms: "Expressions idiomatiques",
  style: "Registre & style",
  verbs: "Verbes & conjugaison",
  subjunctive: "Subjonctif",
  negation: "Négation",
};

// Spanish display labels for the topic ids (the Spanish grammar notebook reads as
// Spanish, same reasoning as the French labels above).
const ES_TOPIC_LABELS: Record<string, string> = {
  tenses: "Tiempos verbales",
  pronouns: "Pronombres",
  nouns: "Sustantivos",
  articles: "Artículos",
  determiners: "Determinantes",
  quantifiers: "Cuantificadores",
  adjectives: "Adjetivos",
  comparatives: "Comparativo y superlativo",
  adverbs: "Adverbios",
  prepositions: "Preposiciones",
  conjunctions: "Conjunciones y conectores",
  questions: "Preguntas y negación",
  conditionals: "Condicionales",
  modals: "Verbos modales",
  passive: "Voz pasiva",
  "reported-speech": "Estilo indirecto",
  "relative-clauses": "Oraciones de relativo",
  clauses: "Estructura de la oración",
  inversion: "Inversión y énfasis",
  "gerunds-infinitives": "Gerundio e infinitivo",
  "word-formation": "Formación de palabras",
  collocations: "Colocaciones",
  "phrasal-verbs": "Verbos con partícula",
  discourse: "Discurso y cohesión",
  idioms: "Expresiones idiomáticas",
  style: "Registro y estilo",
  verbs: "Verbos y conjugación",
  subjunctive: "Subjuntivo",
  negation: "Negación",
};

// German display labels for the topic ids (the German grammar notebook reads as
// German, same reasoning as the French/Spanish labels above). `cases` (Fälle) is
// the German-specific topic — the four cases are central to German grammar.
const DE_TOPIC_LABELS: Record<string, string> = {
  tenses: "Zeitformen",
  pronouns: "Pronomen",
  nouns: "Nomen",
  articles: "Artikel",
  determiners: "Begleiter",
  quantifiers: "Mengenangaben",
  adjectives: "Adjektive",
  comparatives: "Steigerung",
  adverbs: "Adverbien",
  prepositions: "Präpositionen",
  conjunctions: "Konjunktionen & Konnektoren",
  questions: "Fragen & Verneinung",
  conditionals: "Konditionalsätze",
  modals: "Modalverben",
  passive: "Passiv",
  "reported-speech": "Indirekte Rede",
  "relative-clauses": "Relativsätze",
  clauses: "Satzbau & Nebensätze",
  inversion: "Umstellung & Betonung",
  "gerunds-infinitives": "Infinitivkonstruktionen",
  "word-formation": "Wortbildung",
  collocations: "Feste Wendungen",
  "phrasal-verbs": "Trennbare Verben",
  discourse: "Textverknüpfung & Kohäsion",
  idioms: "Redewendungen",
  style: "Register & Stil",
  verbs: "Verben & Konjugation",
  subjunctive: "Konjunktiv",
  negation: "Verneinung",
  cases: "Fälle (Kasus)",
};

const LANG_TOPIC_LABELS: Partial<Record<LearnLangCode, Record<string, string>>> = {
  fr: FR_TOPIC_LABELS,
  es: ES_TOPIC_LABELS,
  de: DE_TOPIC_LABELS,
};

/** Display label for a topic id, in the notebook's content language (default en). */
export function theoryTopicLabel(id: string, lang?: LearnLangCode | string): string {
  const labels = lang ? LANG_TOPIC_LABELS[lang as LearnLangCode] : undefined;
  if (labels?.[id]) return labels[id];
  return THEORY_TOPICS.find((t) => t.id === id)?.label ?? id;
}

/**
 * A single curated grammar entry. `body` is light MARKDOWN (paragraphs, **bold**,
 * `code`, and `- ` lists) — NEVER raw HTML; the reader renders it without any
 * HTML passthrough and the validator (isSafeEntry / scripts/check-theory.mjs)
 * rejects any entry whose text contains an HTML tag, so scraped content can never
 * inject markup.
 */
export interface TheoryEntry {
  /** stable kebab-case slug, e.g. "present-perfect" or "fr-passe-compose" */
  id: string;
  topic: TheoryTopicId;
  level: CefrLevel;
  /** The language this grammar entry TEACHES. Absent ⇒ "en" (all existing English
   *  entries). French entries set "fr", Spanish entries set "es"; the registry
   *  filters by it so a learner only ever sees the notebook for the language they
   *  are studying. */
  language?: LearnLangCode;
  title: string;
  /** one or two plain sentences shown in the list + at the top of the entry */
  summary: string;
  /** light markdown — no raw HTML */
  body: string;
  /** at least one example sentence (the validator requires ≥1) */
  examples: string[];
  /** ids of related entries (rendered as a small "related" strip) */
  related: string[];
}

/**
 * The fields the notebook LIST needs to render, search, and group entries —
 * everything except the markdown `body`/`examples`. Passing these (instead of
 * full entries) into the Learn feed's in-page Theory tab keeps the feed's client
 * bundle small; the full body loads only on the /learn/theory/[id] route.
 */
export type TheoryListItem = Pick<TheoryEntry, "id" | "title" | "summary" | "level" | "topic">;

const CEFR = new Set(["A1", "A2", "B1", "B2", "C1", "C2"]);
// Matches an HTML tag opener (e.g. <p, <script, </div). Used to reject any entry
// text that carries markup — defense-in-depth against scraped content.
const HTML_TAG = /<\/?[a-z][\s\S]*?>/i;

function hasHtml(s: string): boolean {
  return HTML_TAG.test(s);
}

/** True when an entry is structurally valid AND contains no HTML in any text field. */
export function isSafeEntry(e: TheoryEntry): boolean {
  if (!e.id || !e.title || !e.summary || !e.body) return false;
  if (!CEFR.has(e.level)) return false;
  if (!THEORY_TOPIC_IDS.includes(e.topic)) return false;
  if (!Array.isArray(e.examples) || e.examples.length === 0) return false;
  const text = [e.title, e.summary, e.body, ...e.examples].join("\n");
  if (hasHtml(text)) return false;
  return true;
}
