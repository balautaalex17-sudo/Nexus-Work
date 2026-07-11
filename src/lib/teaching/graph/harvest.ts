import { extractWords, normalizeWord } from "@/lib/teaching/words";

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
