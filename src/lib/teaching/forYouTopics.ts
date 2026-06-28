// Pure, import-free topic-ranking for the "For you" feed (U2). No imports / no
// "server-only" so a node probe (active/probe-foryou.mjs) can import and verify
// this exact shipping logic. The DB reads live in forYou.ts, which calls this.
//
// "Tailored" here is a DETERMINISTIC, coherence-anchored blend (no AI call): the
// learner's interest is always the anchor (dominant share), then the topics of
// articles they read/saved, weighted (a saved article counts double a read one),
// deduped, capped. One signal per DISTINCT article, so a burst of saves from one
// article can't dominate the blend.

export interface DerivedTopic {
  /** A clean feed query (passed to getFeed, which lowercases it). */
  topic: string;
  /** The "why you're seeing this" chip text. */
  reason: string;
  /** The interest anchor — gets the dominant share of the blended stream. */
  anchor: boolean;
}

/** One engagement signal = one distinct article the learner read or saved from. */
export interface TopicSignal {
  topic: string;
  saved: boolean;
}

export const MAX_TOPICS = 3;
const DEFAULT_TOPIC = "Space";

export function titleCase(t: string): string {
  return t.replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Build the ordered, deduped "For you" topic list. `interest` is always first
 * (the anchor) when present; the rest are ranked by weighted signal strength.
 * Never returns empty — a thin/no-signal learner gets a sensible default.
 */
export function buildForYouTopics(
  interest: string | null,
  signals: TopicSignal[],
  max: number = MAX_TOPICS,
): DerivedTopic[] {
  // Weight each topic across distinct articles: saved = 2, read-only = 1.
  const weight = new Map<string, { w: number; saved: boolean; display: string }>();
  for (const s of signals) {
    const norm = s.topic.toLowerCase().trim();
    if (!norm) continue;
    const cur = weight.get(norm) ?? { w: 0, saved: false, display: s.topic.trim() };
    cur.w += s.saved ? 2 : 1;
    cur.saved = cur.saved || s.saved;
    weight.set(norm, cur);
  }
  const ranked = [...weight.values()].sort((a, b) => b.w - a.w);

  const out: DerivedTopic[] = [];
  const seen = new Set<string>();
  const push = (topic: string, reason: string, anchor: boolean) => {
    const norm = topic.toLowerCase().trim();
    if (!norm || seen.has(norm)) return;
    seen.add(norm);
    out.push({ topic: topic.trim(), reason, anchor });
  };

  const interestTrim = interest?.trim() || null;
  if (interestTrim) push(interestTrim, `More on ${titleCase(interestTrim)}`, true);

  for (const info of ranked) {
    const reason = info.saved
      ? `Because you saved words about ${titleCase(info.display)}`
      : `Because you read about ${titleCase(info.display)}`;
    push(info.display, reason, false);
  }

  if (out.length === 0) push(DEFAULT_TOPIC, "Popular right now", true);

  return out.slice(0, Math.max(1, max));
}
