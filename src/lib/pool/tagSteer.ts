// Instant Item Bank tag-steered refill (KTD1) — pure selection logic deciding
// which grammar/vocab focus tags a POOL REFILL generation should be nudged
// toward.
//
// This deliberately biases refill toward TAG-COVERAGE GAPS: tags a cohort of
// users is weak on (aggregateWeakTags) that this pool cell does NOT yet cover
// (existingCellTags, i.e. the union of tags already present across the cell's
// rows). Covering a gap grows the cell's usefulness for the next learner who
// hits that weak spot; a tag the cell already covers is skipped so refill
// spends its (rate-limited) generation budget on genuinely new coverage.
//
// PURE and IMPORT-FREE so this file is node-probeable via Node 24 type
// stripping (active/probe-tagsteer.mjs) with zero node_modules resolution —
// the repo's established planEngine.ts / srs.ts / poolFit.ts pattern.

export interface WeakTagCount {
  tag: string;
  count: number;
}

/**
 * Pick up to `max` focus tags for a refill generation.
 *
 * Ranking: aggregateWeakTags sorted by count descending; ties keep their
 * original input order (a stable sort keyed on the original index).
 * Filtering: any tag already present in existingCellTags is dropped
 * (case-insensitive, trimmed comparison) — it is not a coverage gap.
 * Cleanup: empty/whitespace-only tags are dropped; remaining tags are
 * deduped case-insensitively, first occurrence wins, and the returned string
 * keeps that first occurrence's original casing (trimmed, not re-cased).
 */
export function pickFocusTags(
  existingCellTags: string[],
  aggregateWeakTags: WeakTagCount[],
  max = 2,
): string[] {
  if (aggregateWeakTags.length === 0 || max <= 0) return [];

  const covered = new Set(
    existingCellTags
      .map((tag) => tag.trim().toLowerCase())
      .filter((tag) => tag.length > 0),
  );

  // Array.prototype.sort is stable per spec (all engines this repo targets),
  // but pin the original index explicitly so tie order is provably input
  // order even if that guarantee is ever in question.
  const ranked = aggregateWeakTags
    .map((entry, index) => ({ tag: entry.tag, count: entry.count, index }))
    .sort((a, b) => b.count - a.count || a.index - b.index);

  const picked: string[] = [];
  const seen = new Set<string>();

  for (const { tag } of ranked) {
    const trimmed = tag.trim();
    if (trimmed.length === 0) continue;
    const key = trimmed.toLowerCase();
    if (covered.has(key)) continue;
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(trimmed);
    if (picked.length >= max) break;
  }

  return picked;
}
