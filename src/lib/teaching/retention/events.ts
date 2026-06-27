import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { applyGoal } from "./dailyGoal";
import { DEFAULT_ENGAGEMENT, type EngagementState } from "./state";
import { applyStreak, type StreakEvent } from "./streak";

// The impure boundary: read the learner's engagement row, run the pure streak +
// goal transforms, persist the result. RLS scopes everything to the caller (the
// action passes its own user-scoped client). The pure logic above is where the
// behaviour lives; this just loads/stores.

interface EngagementRow {
  streak_current: number;
  streak_longest: number;
  last_active_day: string | null;
  freeze_tokens: number;
  daily_goal: number;
  goal_progress: number;
  goal_day: string | null;
  week_goal_met: number;
  week_start: string | null;
}

function rowToState(r: EngagementRow): EngagementState {
  return {
    current: r.streak_current,
    longest: r.streak_longest,
    lastActiveDay: r.last_active_day,
    freezeTokens: r.freeze_tokens,
    dailyGoal: r.daily_goal,
    goalProgress: r.goal_progress,
    goalDay: r.goal_day,
    weekGoalMet: r.week_goal_met,
    weekStart: r.week_start,
  };
}

function stateToRow(userId: string, s: EngagementState) {
  return {
    user_id: userId,
    streak_current: s.current,
    streak_longest: s.longest,
    last_active_day: s.lastActiveDay,
    freeze_tokens: s.freezeTokens,
    daily_goal: s.dailyGoal,
    goal_progress: s.goalProgress,
    goal_day: s.goalDay,
    week_goal_met: s.weekGoalMet,
    week_start: s.weekStart,
    updated_at: new Date().toISOString(),
  };
}

export interface SessionEventResult {
  state: EngagementState;
  streakEvent: StreakEvent;
  comeback: boolean;
  goalMetToday: boolean;
  grantedFreeze: boolean;
}

/** Apply a completed session to the learner's engagement state on UTC day `today`. */
export async function applySessionEvent(
  supabase: SupabaseClient,
  userId: string,
  today: string,
): Promise<SessionEventResult> {
  const { data } = await supabase
    .from("teaching_engagement")
    .select(
      "streak_current, streak_longest, last_active_day, freeze_tokens, daily_goal, goal_progress, goal_day, week_goal_met, week_start",
    )
    .eq("user_id", userId)
    .maybeSingle<EngagementRow>();

  const base: EngagementState = data ? rowToState(data) : { ...DEFAULT_ENGAGEMENT };

  const streak = applyStreak(base, today);
  const goal = applyGoal(streak.state, today);
  const next = goal.state;

  await supabase.from("teaching_engagement").upsert(stateToRow(userId, next), { onConflict: "user_id" });

  return {
    state: next,
    streakEvent: streak.event,
    comeback: streak.comeback,
    goalMetToday: goal.goalMetToday,
    grantedFreeze: goal.grantedFreeze,
  };
}
