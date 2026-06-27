// The per-user engagement state the Retention Engine transforms. Persisted in
// the teaching_engagement table (one row per user); the pure transforms below
// (streak.ts, dailyGoal.ts) operate on this shape so they stay testable.

export interface EngagementState {
  current: number;
  longest: number;
  lastActiveDay: string | null; // "YYYY-MM-DD" (UTC)
  freezeTokens: number;
  dailyGoal: number;
  goalProgress: number; // sessions toward today's goal
  goalDay: string | null; // the day goalProgress applies to
  weekGoalMet: number; // distinct days this week the goal was met
  weekStart: string | null; // Monday (UTC) of the tracked week
}

export const DEFAULT_ENGAGEMENT: EngagementState = {
  current: 0,
  longest: 0,
  lastActiveDay: null,
  freezeTokens: 0,
  dailyGoal: 1,
  goalProgress: 0,
  goalDay: null,
  weekGoalMet: 0,
  weekStart: null,
};
