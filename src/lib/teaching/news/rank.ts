// Pure, import-free news ranking (A2 curation). Kept dependency-free so it is
// node-probe-checkable (active/probe-curate.mjs imports this directly) and never
// pulls "server-only"/`@/` into a probe. The AI interest score is produced by the
// leveling call; this module only decides ORDER + selection from those scores.
//
// Curation principle (KTD2): interestingness is the PRIMARY signal — a specific,
// substantive, fresh story wins. A missing photo is a BOUNDED penalty (a great
// photoless niche story can still outrank generic photo wire-copy), not a hard
// gate. Items whose host never resolved ("News" — enrich failed entirely) carry
// no real signal, so they only ever backfill at the end. A per-host cap keeps one
// source from dominating, applied as a COUNT-PRESERVING relax (2 → 3 → …) so the
// feed is never thinned: result.length === min(max, items.length).

export interface RankItem {
  hasPhoto: boolean;
  hasSummary: boolean;
  /** resolved publisher host, or "News" when enrichment failed (unranked tier) */
  source: string;
  /** 0..1 interestingness from the leveling call; 0.5 is the neutral fallback */
  interest: number;
}

export interface RankOpts {
  max?: number;
  /** how much a missing photo lowers the score; bounded so interest stays primary */
  photoPenalty?: number;
}

const DEFAULT_MAX = 9;
const DEFAULT_PHOTO_PENALTY = 0.15;
const UNRESOLVED = "News";

function score(it: RankItem, photoPenalty: number): number {
  return it.interest - (it.hasPhoto ? 0 : photoPenalty);
}

// Higher is better. Ties prefer a photo, then a summary, then input order.
function cmp(a: { it: RankItem; i: number }, b: { it: RankItem; i: number }, photoPenalty: number): number {
  const sd = score(b.it, photoPenalty) - score(a.it, photoPenalty);
  if (Math.abs(sd) > 1e-9) return sd;
  if (a.it.hasPhoto !== b.it.hasPhoto) return a.it.hasPhoto ? -1 : 1;
  if (a.it.hasSummary !== b.it.hasSummary) return a.it.hasSummary ? -1 : 1;
  return a.i - b.i;
}

/**
 * Rank candidates interest-first and select up to `max`, returning the chosen
 * INDICES (into the input array) in display order. Resolved-host items rank by
 * interest − bounded photo penalty; a per-host cap relaxes until the target count
 * is reached; unresolved-host items backfill last. Count-preserving.
 */
export function rankAndSelect(items: RankItem[], opts: RankOpts = {}): number[] {
  const max = opts.max ?? DEFAULT_MAX;
  const photoPenalty = opts.photoPenalty ?? DEFAULT_PHOTO_PENALTY;
  const target = Math.min(max, items.length);
  if (target <= 0) return [];

  const indexed = items.map((it, i) => ({ it, i }));
  const ranked = indexed.filter((x) => x.it.source !== UNRESOLVED).sort((a, b) => cmp(a, b, photoPenalty));
  // Dregs: keep a stable, photo-first order (no interest signal to trust).
  const backfill = indexed
    .filter((x) => x.it.source === UNRESOLVED)
    .sort((a, b) => Number(b.it.hasPhoto) - Number(a.it.hasPhoto) || a.i - b.i);

  const chosen: number[] = [];
  const taken = new Set<number>();
  const perHost = new Map<string, number>();

  // Count-preserving per-host cap over the ranked tier.
  for (let cap = 2; chosen.length < target && cap <= ranked.length + 1; cap++) {
    for (const { it, i } of ranked) {
      if (chosen.length >= target) break;
      if (taken.has(i)) continue;
      const n = perHost.get(it.source) ?? 0;
      if (n >= cap) continue;
      perHost.set(it.source, n + 1);
      taken.add(i);
      chosen.push(i);
    }
  }
  // Backfill from unresolved-host dregs to keep the feed full.
  for (const { i } of backfill) {
    if (chosen.length >= target) break;
    chosen.push(i);
  }
  return chosen;
}
