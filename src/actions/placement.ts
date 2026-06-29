"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { PLACEMENT_ITEMS } from "@/lib/placement/bank";
import {
  initAdaptiveState,
  pickNext,
  recordAnswer,
  scoreAdaptive,
  type AdaptiveState,
  type PlacementQuestion,
} from "@/lib/placement/adaptive";
import type { PlacementResult } from "@/lib/placement/scoring";
import { safeActionError } from "@/lib/errors";

// Adaptive placement (C1). State lives in a dedicated placement_sessions row
// (refresh-safe), RLS-scoped to the user. The bank's answer key never leaves the
// server — actions return sanitized questions (no `answer`); the server scores.

interface SessionRow {
  id: string;
  state: unknown;
  result: PlacementResult | null;
  status: string;
}

export interface PlacementStep {
  sessionId: string;
  question: PlacementQuestion | null;
  result: PlacementResult | null;
}

// Defensive coercion of a stored state blob back into a valid AdaptiveState; any
// malformed shape restarts cleanly rather than crashing the run.
function coerceState(raw: unknown): AdaptiveState {
  const fresh = initAdaptiveState();
  if (!raw || typeof raw !== "object") return fresh;
  const s = raw as Partial<AdaptiveState>;
  if (
    !Array.isArray(s.askedIds) ||
    !Array.isArray(s.answers) ||
    typeof s.levelIndex !== "number" ||
    typeof s.inLevelCount !== "number"
  ) {
    return fresh;
  }
  return {
    askedIds: s.askedIds.filter((x): x is string => typeof x === "string"),
    answers: s.answers as AdaptiveState["answers"],
    levelIndex: s.levelIndex,
    inLevelCount: s.inLevelCount,
    inLevelCorrect: typeof s.inLevelCorrect === "number" ? s.inLevelCorrect : 0,
    finished: Boolean(s.finished),
  };
}

async function writeLevel(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  email: string | undefined,
  level: string,
): Promise<void> {
  const row: Record<string, unknown> = { id: userId, cefr_level: level, updated_at: new Date().toISOString() };
  if (email) row.email = email;
  await supabase.from("profiles").upsert(row, { onConflict: "id" });
}

/**
 * Resume the learner's latest placement session, or start a new one. A completed
 * session returns its result; an in-progress one returns the next question.
 */
export async function startOrResumePlacementAction(): Promise<PlacementStep | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { data: existing } = await supabase
      .from("placement_sessions")
      .select("id, state, result, status")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<SessionRow>();

    if (existing) {
      if (existing.status === "completed" && existing.result) {
        return { sessionId: existing.id, question: null, result: existing.result };
      }
      const state = coerceState(existing.state);
      const question = pickNext(state, PLACEMENT_ITEMS);
      if (question) return { sessionId: existing.id, question, result: null };
      // No further question but not yet finalized → score + close it.
      const result = scoreAdaptive(state);
      await supabase
        .from("placement_sessions")
        .update({ state: { ...state, finished: true }, result, status: "completed", updated_at: new Date().toISOString() })
        .eq("id", existing.id)
        .eq("user_id", userId);
      await writeLevel(supabase, userId, claimsData?.claims.email, result.level);
      return { sessionId: existing.id, question: null, result };
    }

    const state = initAdaptiveState();
    const { data: created, error } = await supabase
      .from("placement_sessions")
      .insert({ user_id: userId, state })
      .select("id")
      .single<{ id: string }>();
    if (error || !created) return { error: safeActionError(error, "Could not start the assessment.") };

    return { sessionId: created.id, question: pickNext(state, PLACEMENT_ITEMS), result: null };
  } catch (error) {
    return { error: safeActionError(error, "Could not start the assessment.") };
  }
}

const answerSchema = z.object({
  sessionId: z.string().uuid(),
  itemId: z.string().min(1).max(40),
  choice: z.string().min(1).max(200),
});

/** Record one answer, advance the adaptive walk, and persist. Returns the next
 *  question, or the final result (writing cefr_level) when the run completes. */
export async function answerPlacementAction(
  input: z.infer<typeof answerSchema>,
): Promise<PlacementStep | { error: string }> {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid answer." };

  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { data: row } = await supabase
      .from("placement_sessions")
      .select("id, state, result, status")
      .eq("id", parsed.data.sessionId)
      .eq("user_id", userId)
      .maybeSingle<SessionRow>();
    if (!row) return { error: "Assessment not found." };
    if (row.status === "completed" && row.result) {
      return { sessionId: row.id, question: null, result: row.result };
    }

    const item = PLACEMENT_ITEMS.find((it) => it.id === parsed.data.itemId);
    if (!item || !item.options.includes(parsed.data.choice)) return { error: "Invalid answer." };

    const state = coerceState(row.state);
    const next = recordAnswer(state, item, parsed.data.choice);
    const question = pickNext(next, PLACEMENT_ITEMS);

    if (question && !next.finished) {
      await supabase
        .from("placement_sessions")
        .update({ state: next, updated_at: new Date().toISOString() })
        .eq("id", row.id)
        .eq("user_id", userId);
      return { sessionId: row.id, question, result: null };
    }

    const result = scoreAdaptive(next);
    await supabase
      .from("placement_sessions")
      .update({ state: next, result, status: "completed", updated_at: new Date().toISOString() })
      .eq("id", row.id)
      .eq("user_id", userId);
    await writeLevel(supabase, userId, claimsData?.claims.email, result.level);
    revalidatePath("/dashboard");
    revalidatePath("/settings");
    return { sessionId: row.id, question: null, result };
  } catch (error) {
    return { error: safeActionError(error, "Could not save your answer.") };
  }
}

/** Abandon the current result and start a fresh adaptive run. */
export async function retakePlacementAction(): Promise<PlacementStep | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const state = initAdaptiveState();
    const { data: created, error } = await supabase
      .from("placement_sessions")
      .insert({ user_id: userId, state })
      .select("id")
      .single<{ id: string }>();
    if (error || !created) return { error: safeActionError(error, "Could not start a new assessment.") };

    return { sessionId: created.id, question: pickNext(state, PLACEMENT_ITEMS), result: null };
  } catch (error) {
    return { error: safeActionError(error, "Could not start a new assessment.") };
  }
}
