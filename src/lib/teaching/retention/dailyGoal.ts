import type { EngagementState } from "./state";

// The Monday (UTC) of the week containing `day`. Kept import-free so this pure
// module is node-probe checkable without a TS loader.
function mondayOf(day: string): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

// Pure daily-goal + perfect-week logic (L2). Completing the goal 7 distinct days
// in one week grants a freeze token (the merciful counterweight to loss-aversion).

export interface GoalResult {
  state: EngagementState;
  goalMetToday: boolean;
  newlyMetToday: boolean;
  grantedFreeze: boolean;
}

/** Apply one session toward today's goal on UTC day `today`. */
export function applyGoal(state: EngagementState, today: string): GoalResult {
  const s: EngagementState = { ...state };

  // New day → reset the daily ring.
  if (s.goalDay !== today) {
    s.goalProgress = 0;
    s.goalDay = today;
  }

  const wasMet = s.goalProgress >= s.dailyGoal;
  s.goalProgress += 1;
  const isMet = s.goalProgress >= s.dailyGoal;
  const newlyMet = !wasMet && isMet;

  // Perfect-week: count distinct days this week the goal was newly met.
  const week = mondayOf(today);
  if (s.weekStart !== week) {
    s.weekStart = week;
    s.weekGoalMet = 0;
  }

  let grantedFreeze = false;
  if (newlyMet) {
    s.weekGoalMet += 1;
    if (s.weekGoalMet === 7) {
      s.freezeTokens += 1;
      grantedFreeze = true;
    }
  }

  return { state: s, goalMetToday: isMet, newlyMetToday: newlyMet, grantedFreeze };
}
