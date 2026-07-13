import { extractWords, normalizeWord, splitSentences } from "@/lib/teaching/words";

// Harvest candidate vocabulary from CLEAN, AI-generated leveled-article text
// (KTD5 — never STT transcripts, which are gated out until precision is measured).
// We deliberately favour PRECISION over recall: a candidate is kept only if it
// appears lowercase somewhere in the text, which drops proper nouns (Mars, NASA)
// and sentence-initial-only tokens — both common harvest-noise sources. Lowering
// recall is fine; a noisy known-words set silently corrupts coverage + eRVS.

const LETTERS_RE = /[\p{L}][\p{L}'‘’-]*/gu;

export function harvestCandidates(paragraphs: string[], lang = "en"): string[] {
  const text = paragraphs.join("\n");
  const candidates = extractWords(text, lang); // lowercased, deduped, content words >= 3

  // Which normalized words ever appear with a lowercase initial (i.e. are real
  // words, not proper nouns / only-ever-capitalized tokens).
  const lowerSeen = new Set<string>();
  for (const m of text.matchAll(LETTERS_RE)) {
    const tok = m[0];
    const first = tok[0];
    if (first === first.toLowerCase() && first !== first.toUpperCase()) {
      lowerSeen.add(normalizeWord(tok));
    }
  }

  return candidates.filter((w) => lowerSeen.has(w));
}

/**
 * For each candidate word, the first sentence (in reading order) that actually
 * contains it — the context a harvested word is saved with, so it doesn't sit
 * forever unused-in-context in Vocabulary/Flashcards. A rare non-match (the
 * candidate's normalized form drifted from its printed form) is simply
 * omitted rather than fabricated.
 */
export function firstContextFor(candidates: string[], paragraphs: string[]): Map<string, string> {
  const remaining = new Set(candidates);
  const context = new Map<string, string>();
  for (const paragraph of paragraphs) {
    if (remaining.size === 0) break;
    for (const sentence of splitSentences(paragraph)) {
      if (remaining.size === 0) break;
      for (const word of remaining) {
        const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const re = new RegExp(`(?:^|[^\\p{L}'’-])${escaped}(?:[^\\p{L}'’-]|$)`, "iu");
        if (re.test(sentence)) {
          context.set(word, sentence.trim().slice(0, 400));
          remaining.delete(word);
        }
      }
    }
  }
  return context;
}
