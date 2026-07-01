// Theory Notebook (K6) — a browsable grammar/usage reference for Learn, separate
// from the news feed. Client-safe types (no server imports) so the list, reader,
// and the recast deep-link can all share them.

import type { CefrLevel } from "@/lib/profile/types";

export type { CefrLevel };

// The grammar topic taxonomy. Stable ids (used in entry ids, the recast deep-link
// map, and `related` cross-links). Labels are display strings.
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
] as const;

export type TheoryTopicId = (typeof THEORY_TOPICS)[number]["id"];

export const THEORY_TOPIC_IDS = THEORY_TOPICS.map((t) => t.id) as readonly TheoryTopicId[];

export function theoryTopicLabel(id: string): string {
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
  /** stable kebab-case slug, e.g. "present-perfect" or "first-conditional" */
  id: string;
  topic: TheoryTopicId;
  level: CefrLevel;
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
