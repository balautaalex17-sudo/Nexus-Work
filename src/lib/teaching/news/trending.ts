// Pure, import-free trending extraction — node-probe-checkable (the probe imports
// this .ts directly via Node type-stripping). Derives "Trending now" chips from
// the ACTUAL current feed's headlines (honest: these are the entities in the
// stories on screen, never a fabricated trend list).
//
// Precision-favoring, like the graph harvest: an entity is kept only when the
// evidence is strong (seen capitalized mid-sentence, seen in 2+ headlines, or
// shaped like a proper name — all-caps/mixed-case). Recall is expendable; a
// short list is fine and the UI hides the card below 3 chips.

const BLOCKED = new Set([
  // English sentence starters / generic words that capitalize at position 0.
  "the", "a", "an", "this", "that", "these", "those", "new", "how", "why",
  "what", "when", "where", "who", "which", "after", "before", "inside", "top",
  "more", "most", "one", "two", "three", "first", "last", "next", "big", "old",
  "here", "there", "now", "today", "your", "our", "his", "her", "its", "their",
  // Spanish / French starters (content-language feeds).
  "el", "la", "los", "las", "un", "una", "unos", "unas", "este", "esta",
  "le", "les", "des", "une", "du", "de", "en", "au", "aux", "ce", "cette",
]);

interface Candidate {
  display: string;
  count: number;
  midTitle: boolean;
  properShape: boolean;
  words: number;
}

/** Uppercase-led token ("Mars", "James") — a capitalized-word run member. */
function isCapToken(tok: string): boolean {
  return /^[\p{Lu}][\p{L}\d'’.-]*$/u.test(tok);
}

/** Proper-name SHAPE regardless of position: all-caps (NASA) or internal caps
 *  (SpaceX, iPhone) or contains a digit (GPT-5). */
function isProperShape(tok: string): boolean {
  if (/^[\p{Lu}]{2,}[\d]*$/u.test(tok)) return true; // NASA, AI, GPT4
  if (/\d/.test(tok) && /[\p{L}]/u.test(tok)) return true; // GPT-5, A380
  return /^[\p{L}]+[\p{Lu}]/u.test(tok); // SpaceX, iPhone, McCarthy
}

function normalize(s: string): string {
  return s.toLowerCase().replace(/[’']/g, "'");
}

/**
 * Extract trending entity chips from headline titles. Returns display strings
 * (first-seen casing), ranked by frequency then specificity. Returns [] when
 * fewer than `min` survive — the UI hides the card rather than padding it.
 */
export function extractTrending(titles: string[], max = 8, min = 3): string[] {
  const found = new Map<string, Candidate>();

  for (const title of titles) {
    if (!title) continue;
    const tokens = title.split(/\s+/).filter(Boolean);
    let i = 0;
    while (i < tokens.length) {
      // Strip surrounding punctuation for shape tests but keep the core.
      const core = tokens[i].replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "");
      if (!core || !(isCapToken(core) || isProperShape(core))) {
        i++;
        continue;
      }
      // Grow a run of consecutive capitalized tokens ("James Webb Telescope").
      const run: string[] = [core];
      const start = i;
      let j = i + 1;
      while (j < tokens.length) {
        const nextCore = tokens[j].replace(/^[^\p{L}\d]+|[^\p{L}\d]+$/gu, "");
        if (!nextCore || !isCapToken(nextCore)) break;
        run.push(nextCore);
        j++;
        // A run ends at sentence punctuation on the previous token.
        if (/[.!?:]$/.test(tokens[j - 1])) break;
      }
      i = j;

      // Drop blocked leading words ("The Mars" → "Mars"). A survivor of that
      // strip was capitalized mid-phrase — strong evidence it's a real entity
      // even at title position 0 ("The James Webb telescope" → "James Webb").
      let shifted = false;
      while (run.length > 0 && BLOCKED.has(normalize(run[0]))) {
        run.shift();
        shifted = true;
      }
      if (run.length === 0) continue;
      const display = run.join(" ");
      const key = normalize(display);
      if (key.length < 3 || BLOCKED.has(key)) continue;

      const midTitle = start > 0 || shifted;
      const properShape = run.some(isProperShape);
      const prev = found.get(key);
      if (prev) {
        prev.count++;
        prev.midTitle = prev.midTitle || midTitle;
        prev.properShape = prev.properShape || properShape;
      } else {
        found.set(key, { display, count: 1, midTitle, properShape, words: run.length });
      }
    }
  }

  const kept = [...found.values()].filter(
    // Sentence-initial-only single sightings are too weak unless proper-shaped.
    (c) => c.midTitle || c.properShape || c.count >= 2,
  );
  kept.sort(
    (a, b) =>
      b.count - a.count ||
      b.words - a.words ||
      Number(b.properShape) - Number(a.properShape) ||
      a.display.localeCompare(b.display),
  );

  const out = kept.slice(0, max).map((c) => c.display);
  return out.length >= min ? out : [];
}
