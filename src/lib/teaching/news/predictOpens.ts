// Pure, import-free open-likelihood ranking (the poolFit/forYouTopics recipe --
// no imports / no "server-only" so active/probe-predict.mjs can import and
// verify this exact shipping logic). Deterministic, no AI call: scores each
// feed item by position (hero dominates), topic affinity from the learner's
// existing For-You signals, and a small photo nudge. Used to pick which
// articles get their bodies + glosses pre-warmed in the background.

export interface PredictItem {
  id: string;
  /** Zero-based feed position (0 = hero). */
  index: number;
  /** The item's topic (For You items carry sourceTopic; topic feeds all share one). */
  topic: string;
  hasPhoto: boolean;
}

export interface PredictSignals {
  /** The learner's interest anchor (preferences.learn.topic), lowercased ok. */
  anchorTopic: string | null;
  /** Topics of articles the learner read/saved words from (lowercased ok). */
  affinityTopics: string[];
}

/** Default number of articles warmed per feed serve (spec K). */
export const PREDICT_K = 6;

// Weights: position decays 1/(1+index) with a hero bonus so index 0 is the
// single strongest signal; affinity (saved/read topic) outranks a mid-list
// position but never the hero; photo is a tie-nudge smaller than one position
// step between adjacent top ranks.
const HERO_BONUS = 1.5;
const ANCHOR_BONUS = 0.8;
const AFFINITY_BONUS = 1.0;
const PHOTO_BONUS = 0.15;

function norm(t: string | null | undefined): string {
  return (t ?? "").toLowerCase().trim();
}

/** Rank items by predicted open likelihood; returns the top-k ids, best first. */
export function predictOpens(
  items: PredictItem[],
  signals: PredictSignals,
  k: number = PREDICT_K,
): string[] {
  const anchor = norm(signals.anchorTopic);
  const affinity = new Set(signals.affinityTopics.map(norm).filter(Boolean));

  const scored = items.map((it) => {
    let score = 1 / (1 + it.index);
    if (it.index === 0) score += HERO_BONUS;
    const topic = norm(it.topic);
    if (topic && affinity.has(topic)) score += AFFINITY_BONUS;
    if (topic && anchor && topic === anchor) score += ANCHOR_BONUS;
    if (it.hasPhoto) score += PHOTO_BONUS;
    return { id: it.id, index: it.index, score };
  });

  // Stable: score desc, then original position asc (deterministic ties).
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, Math.max(0, k)).map((s) => s.id);
}
