import "server-only";

import { chatCompletion, chatJson, extractFirstJsonObject, stripJsonFence } from "@/lib/gemini/client";
import { runWithConcurrency } from "@/lib/concurrency";
import { LANGUAGES } from "@/lib/profile/types";
import type { WordEntry } from "@/lib/teaching/feedTypes";

export type { WordEntry } from "@/lib/teaching/feedTypes";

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

// A single request for all ~160 pre-gloss words used to ask for up to ~2400
// completion tokens at maxTokens:1400 — the model reliably hit finish_reason
// "length" mid-object, and chatJson's parser only accepts a FULLY-closed JSON
// object, so one truncated response silently discarded the ENTIRE batch (every
// word in the article showed no gloss). Splitting into small chunks keeps each
// request's token need well under budget, so truncation is now rare; the
// salvage parser below is the safety net for when it still happens.
// Chunk latency is OUTPUT-bound and provider-load-volatile (measured 2026-07-15):
// a 40-word chunk swings 0.8-3.4s on BOTH flash and haiku as OpenRouter load
// shifts, while a 20-word chunk stays ~0.9-1.0s even in the slow windows —
// small chunks beat model choice for tail latency. Exported so the vocab-fill
// budget accounting (scheduleVocabGlossFill) stays in step with the real
// chunk count. maxTokens is 2x the ~250-token need — a runaway bound, not a target.
export const GLOSS_CHUNK_SIZE = 20;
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

/**
 * Regex-recover complete "word": "gloss" pairs from a raw model response that
 * failed to parse as JSON — almost always because it was cut off mid-object at
 * the max_tokens budget. Keeps whatever the model fully emitted before the
 * cutoff instead of losing the whole chunk over one incomplete trailing pair.
 */
function salvagePairs(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  const re = /"([a-z][a-z'’-]{0,79})"\s*:\s*("(?:[^"\\]|\\.)*")/gi;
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
  if (obj.glosses && typeof obj.glosses === "object" && !Array.isArray(obj.glosses)) {
    return obj.glosses as Record<string, unknown>;
  }
  const values = Object.values(obj);
  if (values.length > 0 && values.every((v) => typeof v === "string")) return obj;
  return null;
}

async function callGlossBatch(prompt: string, model?: string): Promise<Record<string, unknown>> {
  const raw = await chatCompletion({
    prompt,
    model: model ?? GLOSS_MODEL,
    json: true,
    temperature: 0.2,
    maxTokens: GLOSS_CHUNK_MAX_TOKENS,
    signal: translateSignal(),
  });
  const stripped = stripJsonFence(raw);
  for (const candidate of [stripped, extractFirstJsonObject(stripped)]) {
    if (!candidate) continue;
    try {
      const map = asGlossMap(JSON.parse(candidate));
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
  // Function words (articles, prepositions, conjunctions, pronouns, auxiliaries)
  // still carry real meaning in context — always translate them contextually
  // (e.g. "how" in "how these computers work" -> the actual ${toLang} word for
  // "how" there), never substitute a grammar-role label like "preposition". Only
  // for a truly closed-class word with nothing to cross (bare "the", infinitive
  // "to", dummy "it" in "it is raining") give the closest natural equivalent
  // ${toLang} speakers would actually say in that spot — still a real word/particle,
  // not a label — and only as an honest last resort, never a confident invention.
  const funcRule = `Function words (articles, prepositions, conjunctions, pronouns, auxiliary/"be" verbs) must ALSO get a real ${toLang} translation for how they're used in that exact context — never a grammatical role label like "preposition" or "definite article". Only when a word truly has no crossable meaning in ${toLang} (e.g. a bare article, a dummy "it", the infinitive "to"), give the closest natural ${toLang} word or particle a ${toLang} speaker would use in that same spot instead of inventing a meaning — still never a bare grammar-term label.`;
  // Each word is copied verbatim from a real sentence, so it already carries its
  // own grammatical form (a conjugated verb, a plural noun, ...). Without this
  // the model tends to collapse a translation to the bare infinitive/lemma
  // ("ran" -> "a alerga" instead of "a alergat"/"a fugit") or drop the article a
  // noun needs in ${toLang} (gato -> "pisica" instead of "pisica"/"o pisica"
  // agreeing in gender/number) — both read as wrong to a learner checking a
  // specific word against the sentence they just read.
  const formRule = `Each ${fromLang} word below is copied EXACTLY as it appears in a real sentence, so it already carries its own grammatical form. Translate that EXACT form into the natural, correctly inflected ${toLang} equivalent: for a verb, match the same tense/person/number (never collapse to the bare infinitive); for a noun, if a natural ${toLang} phrase needs an article/determiner, include one agreeing in gender and number; for a plural, keep it plural. Give the inflected form a ${toLang} speaker would actually say, not an uninflected dictionary headword.`;
  const noEnglishRule = sameLang
    ? ""
    : ` The output MUST be in ${toLang}, never in English — if a word's exact form is ambiguous without more sentence context (e.g. which grammatical gender/case a bare article needs), give your single best ${toLang} guess anyway; never fall back to an English word or gloss.`;

  await runWithConcurrency(chunk(need, GLOSS_CHUNK_SIZE), GLOSS_CHUNK_CONCURRENCY, async (batch) => {
    const list = batch.map((w, i) => `${i + 1}. ${w}`).join("\n");
    const prompt = sameLang
      ? `Give a SHORT, simple ${toLang} definition (2-6 words, no example sentence) for each word below — a language learner's quick gloss. ${funcRule} Return JSON exactly: {"glosses": {"<word>": "<short definition>", ...}} using the EXACT lowercase words below as keys.\n\n${list}`
      : `Translate each ${fromLang} word into ${toLang}. Give the single most common everyday meaning (1-3 words), the gloss a reader wants at a glance — not a full dictionary entry. ${formRule} ${funcRule}${noEnglishRule} Return JSON exactly: {"glosses": {"<word>": "<${toLang} translation>", ...}} using the EXACT lowercase ${fromLang} words below as keys.\n\n${list}`;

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
  const sameLang = fromLang === toLang;
  const prompt = [
    `The ${fromLang} word "${w}" appears in this sentence: ${JSON.stringify(sentence)}.`,
    sameLang
      ? `Give a short ${toLang} definition for the sense used here.`
      : `Give its ${toLang} translation for the sense used in THIS sentence (not other meanings), matching the EXACT grammatical form "${w}" has in that sentence — the same verb tense/person/number if it's a conjugated verb (never the bare infinitive), and if a natural ${toLang} phrase needs an article/determiner for the noun, include one agreeing in gender and number. Including if it's a function word (article, preposition, conjunction, pronoun, auxiliary): translate what it actually means in this context, never a grammatical role label. Only if it truly has no crossable meaning in ${toLang}, give the closest natural ${toLang} word/particle instead of inventing one — never a bare label like "preposition".`,
    `Also give its part of speech and ONE very short ${fromLang} example sentence using the word.`,
    `Return JSON exactly: {"gloss": "<short ${toLang} ${sameLang ? "definition" : "translation"}>", "partOfSpeech": "<noun/verb/adjective/...>", "example": "<short ${fromLang} sentence>"}.`,
  ].join(" ");

  try {
    const parsed = await chatJson<{ gloss?: string; partOfSpeech?: string; example?: string }>({
      prompt,
      model: model ?? GLOSS_MODEL,
      temperature: 0.2,
      maxTokens: 300,
      signal: translateSignal(),
    });
    const gloss = (parsed.gloss ?? "").trim();
    if (!gloss) return null;
    const entry: WordEntry = {
      gloss,
      partOfSpeech: (parsed.partOfSpeech ?? "").trim() || undefined,
      example: (parsed.example ?? "").trim() || undefined,
    };
    if (entryCache.size < MAX_ENTRY_CACHE) entryCache.set(key, entry);
    return entry;
  } catch (error) {
    console.error("[translate] translateWordEntry failed", error);
    return null;
  }
}
