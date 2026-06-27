import type { EngagementState } from "./state";

// Whole UTC days from `a` to `b`. Kept import-free (no ./dates) so this pure
// module is node-probe checkable without a TS loader.
function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

// Pure streak state machine (L1). Aggressive loss-aversion, merciful by design:
// a freeze token auto-covers a missed day so one slip doesn't churn the learner.
// A broken streak resets to 1 with a "comeback" flag (no guilt copy).

export type StreakEvent = "first" | "same-day" | "advanced" | "frozen" | "broken";

export interface StreakResult {
  state: EngagementState;
  event: StreakEvent;
  comeback: boolean;
}

/** Apply one qualifying session on UTC day `today`. */
export function applyStreak(state: EngagementState, today: string): StreakResult {
  const { lastActiveDay } = state;

  if (lastActiveDay === today) {
    return { state, event: "same-day", comeback: false };
  }

  if (lastActiveDay === null) {
    const current = 1;
    return {
      state: { ...state, current, longest: Math.max(state.longest, current), lastActiveDay: today },
      event: "first",
      comeback: false,
    };
  }

  const gap = daysBetween(lastActiveDay, today);
  // Out-of-order / clock-skew guard: a session dated before the last active day
  // is treated as a same-day no-op.
  if (gap <= 0) return { state, event: "same-day", comeback: false };

  if (gap === 1) {
    const current = state.current + 1;
    return {
      state: { ...state, current, longest: Math.max(state.longest, current), lastActiveDay: today },
      event: "advanced",
      comeback: false,
    };
  }

  // gap > 1 → (gap - 1) missed days. A freeze covers them if there are enough.
  const missed = gap - 1;
  if (state.freezeTokens >= missed) {
    const current = state.current + 1;
    return {
      state: {
        ...state,
        current,
        longest: Math.max(state.longest, current),
        freezeTokens: state.freezeTokens - missed,
        lastActiveDay: today,
      },
      event: "frozen",
      comeback: false,
    };
  }

  return {
    state: { ...state, current: 1, lastActiveDay: today },
    event: "broken",
    comeback: true,
  };
}
