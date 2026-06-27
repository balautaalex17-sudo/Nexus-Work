// Known-word coverage (Phase D / U8). Pure + import-free so it is node-probe
// checkable. Coverage = the fraction of a text's content words the learner
// already knows; it drives the comfortable-input band (a leveled article should
// sit around 95-97% known so it stretches without overwhelming).

const LEVEL_ORDER = ["A1", "A2", "B1", "B2", "C1", "C2"];

/** Fraction (0..1) of `textLemmas` present in the learner's known set. */
export function coverage(knownLemmas: Set<string>, textLemmas: string[]): number {
  if (textLemmas.length === 0) return 1;
  let known = 0;
  for (const w of textLemmas) if (knownLemmas.has(w)) known++;
  return known / textLemmas.length;
}

/**
 * Conservatively nudge the next article's level by coverage. Only acts on STRONG
 * signal (enough known words) so a young, sparse graph never jerks the level
 * around: too easy (coverage well above the band) steps up, too hard steps down,
 * one level at a time; otherwise the base level is kept.
 */
export function adjustLevelByCoverage(baseLevel: string, cov: number, wordsKnown: number): string {
  const i = LEVEL_ORDER.indexOf(baseLevel);
  if (i < 0 || wordsKnown < 60) return baseLevel;
  if (cov > 0.98 && i < LEVEL_ORDER.length - 1) return LEVEL_ORDER[i + 1];
  if (cov < 0.9 && i > 0) return LEVEL_ORDER[i - 1];
  return baseLevel;
}
