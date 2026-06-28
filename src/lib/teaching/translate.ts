import "server-only";

import { chatJson } from "@/lib/gemini/client";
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

function cacheKey(word: string, from: string, to: string): string {
  return `${from}|${to}|${word.toLowerCase()}`;
}

function translateSignal(): AbortSignal {
  const ms = Number(process.env.AI_TRANSLATE_TIMEOUT_MS ?? "9000");
  return AbortSignal.timeout(Number.isFinite(ms) ? ms : 9000);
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
  const list = need.map((w, i) => `${i + 1}. ${w}`).join("\n");
  // Function words (articles, prepositions, conjunctions, pronouns, auxiliaries)
  // often have no clean translation; ask for a short grammatical role instead so a
  // tap on "the"/"of" always yields something useful rather than a blank.
  const funcRule = `For function words with no real ${toLang} translation (articles, prepositions, conjunctions, pronouns, auxiliary/"be" verbs), give a SHORT grammatical role in ${toLang} instead (e.g. "definite article", "preposition") — never leave one blank.`;
  const prompt = sameLang
    ? `Give a SHORT, simple ${toLang} definition (2-6 words, no example sentence) for each word below — a language learner's quick gloss. ${funcRule} Return JSON exactly: {"glosses": {"<word>": "<short definition>", ...}} using the EXACT lowercase words below as keys.\n\n${list}`
    : `Translate each ${fromLang} word into ${toLang}. Give the single most common everyday meaning (1-3 words), the gloss a reader wants at a glance — not a full dictionary entry. ${funcRule} Return JSON exactly: {"glosses": {"<word>": "<${toLang} translation>", ...}} using the EXACT lowercase ${fromLang} words below as keys.\n\n${list}`;

  try {
    const parsed = await chatJson<{ glosses?: Record<string, unknown> }>({
      prompt,
      temperature: 0.2,
      maxTokens: 1400,
      signal: translateSignal(),
    });
    const g = parsed.glosses ?? {};
    for (const w of need) {
      const v = g[w] ?? g[w.toLowerCase()];
      if (typeof v === "string" && v.trim()) {
        const gloss = v.trim();
        out[w] = gloss;
        if (glossCache.size < MAX_CACHE) glossCache.set(cacheKey(w, fromLang, toLang), gloss);
      }
    }
  } catch (error) {
    console.error("[translate] translateWords failed", error);
  }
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
): Promise<WordEntry | null> {
  const w = word.toLowerCase().trim();
  if (!w) return null;
  const sameLang = fromLang === toLang;
  const prompt = [
    `The ${fromLang} word "${w}" appears in this sentence: ${JSON.stringify(sentence)}.`,
    sameLang
      ? `Give a short ${toLang} definition for the sense used here.`
      : `Give its ${toLang} translation for the sense used in THIS sentence (not other meanings). If it is a function word with no real translation (article, preposition, conjunction, pronoun, auxiliary), give a short grammatical role in ${toLang} instead — never leave the gloss blank.`,
    `Also give its part of speech and ONE very short ${fromLang} example sentence using the word.`,
    `Return JSON exactly: {"gloss": "<short ${toLang} ${sameLang ? "definition" : "translation"}>", "partOfSpeech": "<noun/verb/adjective/...>", "example": "<short ${fromLang} sentence>"}.`,
  ].join(" ");

  try {
    const parsed = await chatJson<{ gloss?: string; partOfSpeech?: string; example?: string }>({
      prompt,
      temperature: 0.2,
      maxTokens: 300,
      signal: translateSignal(),
    });
    const gloss = (parsed.gloss ?? "").trim();
    if (!gloss) return null;
    return {
      gloss,
      partOfSpeech: (parsed.partOfSpeech ?? "").trim() || undefined,
      example: (parsed.example ?? "").trim() || undefined,
    };
  } catch (error) {
    console.error("[translate] translateWordEntry failed", error);
    return null;
  }
}
