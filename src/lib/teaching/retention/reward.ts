// Pure reward selection (L3/L7). The NUMBERS are real (passed in); only the
// praise wording varies by seed — the variable envelope over honest data. Plus
// one-time milestone detection.

export interface RewardInput {
  wordsLearned: number;
  wordsKnownAfter: number;
  streakAfter: number;
  milestone: string | null;
}

export interface RewardPayload extends RewardInput {
  praise: string;
}

const PRAISE = [
  "You kept at it — that consistency is what builds real fluency.",
  "Nice work. Every word you meet again is one step closer to known.",
  "Your reading is getting braver. Keep going.",
  "Small daily reps beat big rare ones. You're doing it right.",
  "Another step, and the words are starting to stick.",
];

/** Real gains + a seed-selected praise line (deterministic for a given seed). */
export function buildReward(input: RewardInput, seed: number): RewardPayload {
  const i = ((Math.trunc(seed) % PRAISE.length) + PRAISE.length) % PRAISE.length;
  return { ...input, praise: PRAISE[i] };
}

export interface Milestone {
  key: string;
  label: string;
}

/** The first real, unseen milestone (or null). Fired once via seen_milestones. */
export function nextMilestone(
  streak: number,
  wordsKnown: number,
  seen: Record<string, true>,
): Milestone | null {
  const candidates: { key: string; label: string; hit: boolean }[] = [
    { key: "words-100", label: "100 words known", hit: wordsKnown >= 100 },
    { key: "words-500", label: "500 words known", hit: wordsKnown >= 500 },
    { key: "words-1000", label: "1,000 words known", hit: wordsKnown >= 1000 },
    { key: "streak-7", label: "7-day streak", hit: streak >= 7 },
    { key: "streak-30", label: "30-day streak", hit: streak >= 30 },
    { key: "streak-100", label: "100-day streak", hit: streak >= 100 },
  ];
  for (const c of candidates) {
    if (c.hit && !seen[c.key]) return { key: c.key, label: c.label };
  }
  return null;
}
