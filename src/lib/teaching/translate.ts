import "server-only";

import { chatCompletion, chatJson, extractFirstJsonObject, stripJsonFence } from "@/lib/gemini/client";
import { runWithConcurrency } from "@/lib/concurrency";
import { LANGUAGES } from "@/lib/profile/types";
import {
  buildWordEntryPrompt,
  normalizeWordEntry,
  type WordEntry,
} from "@/lib/teaching/wordDetails";

export type { WordEntry } from "@/lib/teaching/wordDetails";

// Real tap-to-gloss translation (U5). Reuses the batched chatJson pattern from
// aiExplain: one JSON call for many words, a timeout, and a graceful empty-map
// fallback so a tap never breaks the reader. A module-level cache means an
// already-translated word is never re-sent — under Fluid Compute the instance is
// reused across requests, so repeat words (and the same article reopened) are
// free. Durable per-article caching lives on the leveled_articles row.

export function languageName(code: string | null | undefined): string {
  if (!code) return "English";
  return LANGUAGES.find((l) => l.code === code)?.label ?? "English";
}

const glossCache = new Map<string, string>(); // "from|to|word" -> gloss
const MAX_CACHE = 5000;

// FNV-1a 32-bit hash (hex string) — cheap, dependency-free way to key a cache
// entry by sentence CONTENT without storing the whole sentence in the key.
function fnv1a(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

// A word's fuller entry depends on the SENTENCE it appears in (the same word
// can mean something different two sentences apart), so the key must fold in
// sentence content, not just the word.
export function wordEntryKey(word: string, sentence: string): string {
  return `${word.toLowerCase().trim()}#${fnv1a(sentence.trim())}`;
}

// In-memory second-tap entry cache (this instance only) — a repeat tap on a
// warm Fluid Compute instance is free. The durable, shared-across-learners
// layer lives on leveled_articles.body.entries (see feed.ts), keyed the same
// way; this is just the fast local hit before that round-trip.
const entryCache = new Map<string, WordEntry>(); // "from|to|word#sentenceHash" -> entry
const MAX_ENTRY_CACHE = 2000;

// Batch translation sends bare words with no sentence context, so a word that
// needs grammatical context to translate correctly (German's der/die/das/den —
// all "the", but the right Romanian form depends on gender/case the model can't
// see in isolation) sometimes gets a lazy English echo instead of a real ${toLang}
// guess. Catch the common case: reject a gloss that IS one of these very common
// English function words when the target language isn't English — better to
// leave the word out of the cache (falls back to the sentence-aware second-tap
// lookup, which has the context to get it right) than cache a wrong-language gloss.
const ENGLISH_STOPWORD_ECHO = new Set([
  "the", "a", "an", "and", "or", "but", "of", "with", "not", "in", "on", "at",
  "to", "is", "are", "was", "were", "will", "will be", "she", "he", "it",
  "they", "we", "you", "about", "for", "this", "that", "these", "those",
  "be", "been", "being", "has", "have", "had", "from", "by", "as", "if",
]);

function looksLikeEnglishEcho(gloss: string, toLang: string): boolean {
  if (toLang === "English") return false;
  return ENGLISH_STOPWORD_ECHO.has(gloss.toLowerCase().trim());
}

function cacheKey(word: string, from: string, to: string): string {
  return `${from}|${to}|${word.toLowerCase()}`;
}

function translateSignal(): AbortSignal {
  const ms = Number(process.env.AI_TRANSLATE_TIMEOUT_MS ?? "9000");
  return AbortSignal.timeout(Number.isFinite(ms) ? ms : 9000);
}

// Compact keyed maps preserve source-word alignment while a concise prompt and
// minimal reasoning let one request safely cover 40 words. A 240-word article
// therefore needs six requests across two waves instead of twelve across three.
// Exported so vocab-fill budget accounting stays synchronized with this count.
export const GLOSS_CHUNK_SIZE = 40;
const GLOSS_CHUNK_MAX_TOKENS = 500;
const GLOSS_CHUNK_CONCURRENCY = 5;

// Gloss batches and word entries default to a fast model: a 40-word chunk is
// output-bound (~350 tokens), so the default haiku's ~115-125 tok/s makes it
// ~3s while flash serves the same chunk in ~1-1.5s — and flash already handles
// the leveling + landing-demo gloss pipelines. An explicit `model` param (the
// landing demo passes its own) still wins. Override via OPENROUTER_GLOSS_MODEL
// (trim+fallback so a blank env var can't silently select "").
const GLOSS_MODEL = process.env.OPENROUTER_GLOSS_MODEL?.trim() || "google/gemini-3.5-flash";

function chunk<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

function glossBatchInput(
  words: string[],
  contextByWord?: Record<string, string>,
): { words: Array<[string, number | null]>; sentences: string[] } {
  const sentences: string[] = [];
  const sentenceIndexes = new Map<string, number>();
  return {
    sentences,
    words: words.map((word) => {
      const sentence = contextByWord?.[word]?.trim();
      if (!sentence) return [word, null];
      let index = sentenceIndexes.get(sentence);
      if (index === undefined) {
        index = sentences.length;
        sentenceIndexes.set(sentence, index);
        sentences.push(sentence.slice(0, 500));
      }
      return [word, index];
    }),
  };
}

/**
 * Regex-recover complete "word": "gloss" pairs from a raw model response that
 * failed to parse as JSON — almost always because it was cut off mid-object at
 * the max_tokens budget. Keeps whatever the model fully emitted before the
 * cutoff instead of losing the whole chunk over one incomplete trailing pair.
 */
function salvagePairs(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /"([\p{L}][\p{L}'’-]{0,79})"\s*:\s*("(?:[^"\\]|\\.)*")/giu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const key = m[1].toLowerCase();
    if (key === "glosses") continue;
    try {
      const value = (JSON.parse(m[2]) as string).trim();
      if (value) out[key] = value;
    } catch {
      // Malformed escape in the salvaged fragment — skip this one pair only.
    }
  }
  return out;
}

// The model does not always honor the {"glosses": {...}} wrapper — flash in
// particular sometimes returns the BARE word->gloss map (valid JSON, so the
// old `parsed.glosses ?? {}` silently discarded a perfect batch). Accept the
// wrapper first, then a flat all-string-values object, else signal "not a map".
function asGlossMap(parsed: unknown): Record<string, unknown> | null {
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const obj = parsed as Record<string, unknown>;
  const wrapped = obj.g ?? obj.glosses;
  if (wrapped && typeof wrapped === "object" && !Array.isArray(wrapped)) {
    return wrapped as Record<string, unknown>;
  }
  const values = Object.values(obj);
  if (values.length > 0 && values.every((v) => typeof v === "string")) return obj;
  return null;
}

async function callGlossBatch(
  prompt: string,
  model?: string,
): Promise<Record<string, unknown>> {
  const raw = await chatCompletion({
    prompt,
    model: model ?? GLOSS_MODEL,
    json: true,
    temperature: 0.2,
    maxTokens: GLOSS_CHUNK_MAX_TOKENS,
    reasoningEffort: "minimal",
    allowTruncated: true,
    signal: translateSignal(),
  });
  const stripped = stripJsonFence(raw);
  for (const candidate of [stripped, extractFirstJsonObject(stripped)]) {
    if (!candidate) continue;
    try {
      const parsed = JSON.parse(candidate);
      const map = asGlossMap(parsed);
      if (map) return map;
    } catch {
      // Not parseable as-is — try the next candidate, then salvage.
    }
  }
  return salvagePairs(stripped);
}

/**
 * Translate a batch of single words from `fromLang` to `toLang` (language NAMES,
 * e.g. "English" -> "Romanian"). Returns a lowercased-word -> gloss map. Only
 * words not already cached are sent to the model. When the two languages are the
 * same (the learner's L1 is English), returns a short same-language definition
 * instead of a translation.
 */
export async function translateWords(
  words: string[],
  fromLang: string,
  toLang: string,
  model?: string,
  contextByWord?: Record<string, string>,
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  const need: string[] = [];
  const seen = new Set<string>();
  for (const raw of words) {
    const w = raw.toLowerCase().trim();
    if (!w || seen.has(w)) continue;
    seen.add(w);
    const hit = glossCache.get(cacheKey(w, fromLang, toLang));
    if (hit !== undefined) out[w] = hit;
    else need.push(w);
  }
  if (need.length === 0) return out;

  const sameLang = fromLang === toLang;
  await runWithConcurrency(chunk(need, GLOSS_CHUNK_SIZE), GLOSS_CHUNK_CONCURRENCY, async (batch) => {
    const input = glossBatchInput(batch, contextByWord);
    const prompt = sameLang
      ? `Define every ${toLang} word in input.words simply in 2-6 ${toLang} words as used in input.sentences. Each item is [exactWord,sentenceIndex|null]; null means use the common sense. Include function words. Return only {"g":{"<exact word>":"<definition>"}} with every exact word as a key. Input: ${JSON.stringify(input)}`
      : `Translate only each exact ${fromLang} word in input.words into a natural 1-3 word ${toLang} quick gloss as used in input.sentences. Each item is [exactWord,sentenceIndex|null]; null means use the common sense. The sentence only disambiguates the word: never borrow a neighboring content word or translate the whole phrase. Preserve its form. For a function word with no standalone ${toLang} equivalent, give a short ${toLang} role label instead of copying the source word. Return only {"g":{"<exact word>":"<${toLang} gloss>"}} with every exact word as a key. Input: ${JSON.stringify(input)}`;

    try {
      const g = await callGlossBatch(prompt, model);
      for (const w of batch) {
        const v = g[w] ?? g[w.toLowerCase()];
        if (typeof v === "string" && v.trim()) {
          const gloss = v.trim();
          if (looksLikeEnglishEcho(gloss, toLang)) continue;
          out[w] = gloss;
          if (glossCache.size < MAX_CACHE) glossCache.set(cacheKey(w, fromLang, toLang), gloss);
        }
      }
    } catch (error) {
      console.error("[translate] translateWords batch failed", error);
    }
  });

  return out;
}

/**
 * A fuller entry for one word in its sentence (the second-tap depth): the
 * sense-specific gloss, part of speech, and one short example. Best-effort —
 * returns null on failure so the reader degrades to the quick gloss.
 */
export async function translateWordEntry(
  word: string,
  sentence: string,
  fromLang: string,
  toLang: string,
  model?: string,
): Promise<WordEntry | null> {
  const w = word.toLowerCase().trim();
  if (!w) return null;
  const key = `${fromLang}|${toLang}|${wordEntryKey(w, sentence)}`;
  const cached = entryCache.get(key);
  if (cached) return cached;
  const prompt = buildWordEntryPrompt({ word: w, sentence, fromLang, toLang });

  try {
    const parsed = await chatJson<unknown>({
      prompt,
      model: model ?? GLOSS_MODEL,
      temperature: 0.2,
      maxTokens: 450,
      reasoningEffort: "minimal",
      signal: translateSignal(),
    });
    const entry = normalizeWordEntry(parsed, fromLang);
    if (!entry) return null;
    if (entryCache.size < MAX_ENTRY_CACHE) entryCache.set(key, entry);
    return entry;
  } catch (error) {
    console.error("[translate] translateWordEntry failed", error);
    return null;
  }
}
