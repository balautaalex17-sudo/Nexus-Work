"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";
import { utcDay } from "@/lib/teaching/retention/dates";
import { applySessionEvent } from "@/lib/teaching/retention/events";
import { buildReward, nextMilestone, type RewardPayload } from "@/lib/teaching/retention/reward";

// Engagement actions (U2). recordSessionAction is the boundary the conversation
// loop calls on completion (Phase E) — it advances the streak/goal and returns
// the reward reveal payload. getEngagementAction feeds the streak chip / goal
// ring (Phase F wires the UI). Real numbers only (no fabrication).

const recordSchema = z.object({
  wordsLearned: z.number().int().min(0).max(1000),
  wordsKnownAfter: z.number().int().min(0).max(1_000_000),
});

export interface RecordSessionResult {
  reward: RewardPayload;
  streakEvent: string;
  grantedFreeze: boolean;
}

export async function recordSessionAction(
  input: z.infer<typeof recordSchema>,
): Promise<{ result: RecordSessionResult } | { error: string }> {
  const parsed = recordSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid session result." };

  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const today = utcDay();
    const ev = await applySessionEvent(supabase, userId, today);

    // One-time milestone: detect vs seen_milestones, mark if new.
    const { data: row } = await supabase
      .from("teaching_engagement")
      .select("seen_milestones")
      .eq("user_id", userId)
      .maybeSingle<{ seen_milestones: Record<string, true> | null }>();

    const seen = row?.seen_milestones ?? {};
    const ms = nextMilestone(ev.state.current, parsed.data.wordsKnownAfter, seen);
    if (ms) {
      seen[ms.key] = true;
      await supabase.from("teaching_engagement").update({ seen_milestones: seen }).eq("user_id", userId);
    }

    const reward = buildReward(
      {
        wordsLearned: parsed.data.wordsLearned,
        wordsKnownAfter: parsed.data.wordsKnownAfter,
        streakAfter: ev.state.current,
        milestone: ms?.label ?? null,
      },
      Date.now(),
    );

    return { result: { reward, streakEvent: ev.streakEvent, grantedFreeze: ev.grantedFreeze } };
  } catch (error) {
    return { error: safeActionError(error, "Could not record the session.") };
  }
}

export interface EngagementView {
  streak: number;
  longest: number;
  atRisk: boolean;
  freezeTokens: number;
  dailyGoal: number;
  goalProgress: number;
  goalMet: boolean;
}

interface EngagementViewRow {
  streak_current: number;
  streak_longest: number;
  last_active_day: string | null;
  freeze_tokens: number;
  daily_goal: number;
  goal_progress: number;
  goal_day: string | null;
}

export async function getEngagementAction(): Promise<
  { engagement: EngagementView } | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const today = utcDay();
    const { data } = await supabase
      .from("teaching_engagement")
      .select("streak_current, streak_longest, last_active_day, freeze_tokens, daily_goal, goal_progress, goal_day")
      .eq("user_id", userId)
      .maybeSingle<EngagementViewRow>();

    if (!data) {
      return {
        engagement: {
          streak: 0,
          longest: 0,
          atRisk: false,
          freezeTokens: 0,
          dailyGoal: 1,
          goalProgress: 0,
          goalMet: false,
        },
      };
    }

    const goalToday = data.goal_day === today ? data.goal_progress : 0;
    return {
      engagement: {
        streak: data.streak_current,
        longest: data.streak_longest,
        // At risk: has a streak but hasn't shown up today yet.
        atRisk: data.streak_current > 0 && data.last_active_day !== today,
        freezeTokens: data.freeze_tokens,
        dailyGoal: data.daily_goal,
        goalProgress: goalToday,
        goalMet: goalToday >= data.daily_goal,
      },
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your progress.") };
  }
}
