// Deterministic cloze-deletion builder — no AI call. Blanks the FIRST whole-word
// occurrence of `word` inside `sentence` (case-insensitive), so a saved word's
// own real-article context becomes a recall prompt instead of a flashcard.

export interface ClozeCard {
  before: string;
  answer: string;
  after: string;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Returns null when the sentence doesn't actually contain the word (can't cloze it). */
export function buildCloze(sentence: string, word: string): ClozeCard | null {
  const trimmedWord = word.trim();
  if (!sentence.trim() || !trimmedWord) return null;
  // A saved "word" can be a short phrase; blank on its first token so the match
  // stays a single whole word within the sentence.
  const firstToken = trimmedWord.split(/\s+/)[0];
  if (!firstToken) return null;
  const re = new RegExp(`\\b${escapeRegExp(firstToken)}\\b`, "i");
  const match = re.exec(sentence);
  if (!match) return null;
  return {
    before: sentence.slice(0, match.index),
    answer: match[0],
    after: sentence.slice(match.index + match[0].length),
  };
}
