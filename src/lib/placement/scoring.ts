import { CEFR_LEVELS, type CefrLevel } from "@/lib/profile/types";
import { PLACEMENT_ITEMS } from "@/lib/placement/bank";

// Transparent placement scoring: a CEFR level is "passed" when the learner gets
// at least half of its items right; the estimate is the highest passed level.
// If nothing passes, fall to one level below the lowest tested band.

const PASS_RATIO = 0.5;

export interface LevelBreakdown {
  level: CefrLevel;
  correct: number;
  total: number;
}

export interface PlacementResult {
  level: CefrLevel;
  correctCount: number;
  total: number;
  breakdown: LevelBreakdown[];
}

function levelBelow(level: CefrLevel): CefrLevel {
  const i = CEFR_LEVELS.indexOf(level);
  return CEFR_LEVELS[Math.max(0, i - 1)];
}

export function scorePlacement(answers: Record<string, string>): PlacementResult {
  const tally = new Map<CefrLevel, { correct: number; total: number }>();
  let correctCount = 0;

  for (const item of PLACEMENT_ITEMS) {
    const bucket = tally.get(item.level) ?? { correct: 0, total: 0 };
    bucket.total += 1;
    const given = (answers[item.id] ?? "").trim();
    if (given && given === item.answer) {
      bucket.correct += 1;
      correctCount += 1;
    }
    tally.set(item.level, bucket);
  }

  // Ascending CEFR order, tested levels only.
  const breakdown: LevelBreakdown[] = CEFR_LEVELS.filter((l) => tally.has(l)).map((level) => {
    const b = tally.get(level) ?? { correct: 0, total: 0 };
    return { level, correct: b.correct, total: b.total };
  });

  let passed: CefrLevel | null = null;
  for (const b of breakdown) {
    if (b.total > 0 && b.correct / b.total >= PASS_RATIO) passed = b.level;
  }

  const lowestTested = breakdown[0]?.level ?? "A1";
  const level = passed ?? levelBelow(lowestTested);

  return { level, correctCount, total: PLACEMENT_ITEMS.length, breakdown };
}
