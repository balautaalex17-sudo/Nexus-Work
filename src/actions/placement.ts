"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { safeActionError } from "@/lib/errors";
import { examSchema, type Exam } from "@/lib/exercises/types";
import {
  initAdaptiveState,
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  pickNext,
  PLACEMENT_STATE_VERSION,
  QUESTIONS_PER_LEVEL,
  recordAnswer,
  scoreAdaptive,
  type AdaptiveState,
  type PlacementQuestion,
} from "@/lib/placement/adaptive";
import {
  placementExamLabel,
  placementItemsForExam,
  placementStartLevelForExam,
} from "@/lib/placement/banks";
import { placementResultSchema, type PlacementResult } from "@/lib/placement/scoring";
import { updateStandaloneMistakeLog } from "@/lib/exercises/mistakeLog";
import { placementMistakeLogEntries } from "@/lib/placement/mistakes";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { contentLanguageForExam } from "@/lib/teaching/language";

interface SessionRow {
  id: string;
  exam: string;
  state: unknown;
  result: unknown;
  mistake_log: unknown;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface PlacementStep {
  sessionId: string;
  exam: Exam;
  examLabel: string;
  question: PlacementQuestion | null;
  result: PlacementResult | null;
}

const adaptiveStateSchema = z
  .object({
    version: z.literal(PLACEMENT_STATE_VERSION),
    exam: examSchema,
    seed: z.number().int().nonnegative(),
    askedIds: z.array(z.string()),
    answers: z.array(
      z.object({
        id: z.string(),
        level: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
        skill: z.enum(["reading", "use-of-english"]),
        correct: z.boolean(),
      }),
    ),
    levelIndex: z.number().int().min(0).max(5),
    inLevelCount: z.number().int().min(0).max(QUESTIONS_PER_LEVEL),
    inLevelCorrect: z.number().int().min(0).max(QUESTIONS_PER_LEVEL),
    finished: z.boolean(),
  })
  .strict();

function freshState(exam: Exam): AdaptiveState {
  return initAdaptiveState(exam, placementStartLevelForExam(exam), randomInt(0, 2_147_483_647));
}

function stateIsConsistent(state: AdaptiveState, exam: Exam): boolean {
  if (state.exam !== exam || state.askedIds.length !== state.answers.length) return false;
  if (state.askedIds.length > MAX_QUESTIONS || new Set(state.askedIds).size !== state.askedIds.length) return false;
  if (state.inLevelCorrect > state.inLevelCount || state.inLevelCount > state.answers.length) return false;
  if (state.finished && state.answers.length < MIN_QUESTIONS) return false;

  const items = placementItemsForExam(exam);
  const itemById = new Map(items.map((item) => [item.id, item]));
  for (let index = 0; index < state.answers.length; index += 1) {
    const answer = state.answers[index];
    const item = itemById.get(answer.id);
    if (state.askedIds[index] !== answer.id || !item) return false;
    if (answer.level !== item.level || answer.skill !== item.skill) return false;
  }

  const currentLevel = ["A1", "A2", "B1", "B2", "C1", "C2"][state.levelIndex];
  const currentAnswers = state.answers.slice(state.answers.length - state.inLevelCount);
  return (
    currentAnswers.every((answer) => answer.level === currentLevel) &&
    currentAnswers.filter((answer) => answer.correct).length === state.inLevelCorrect
  );
}

function coerceState(raw: unknown, exam: Exam): { state: AdaptiveState; recovered: boolean } {
  const parsed = adaptiveStateSchema.safeParse(raw);
  if (parsed.success && stateIsConsistent(parsed.data, exam)) {
    return { state: parsed.data, recovered: false };
  }
  return { state: freshState(exam), recovered: true };
}

function placementStep(
  sessionId: string,
  exam: Exam,
  question: PlacementQuestion | null,
  result: PlacementResult | null,
): PlacementStep {
  return { sessionId, exam, examLabel: placementExamLabel(exam), question, result };
}

function throwDatabaseError(error: { message?: string } | null): never {
  throw new Error(error?.message || "Database request failed.");
}

function isUniqueViolation(error: { code?: string } | null): boolean {
  return error?.code === "23505";
}

async function targetExam(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  requestedExam?: string,
): Promise<Exam> {
  const requested = examSchema.safeParse(requestedExam);
  if (requested.success) return requested.data;

  const { data, error } = await supabase
    .from("profiles")
    .select("target_exam")
    .eq("id", userId)
    .maybeSingle<{ target_exam: string | null }>();
  if (error) throwDatabaseError(error);
  const parsed = examSchema.safeParse(data?.target_exam);
  return parsed.success ? parsed.data : "FCE";
}

async function writeLevelIfCurrentTarget(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  exam: Exam,
  level: string,
): Promise<void> {
  const { data, error: readError } = await supabase
    .from("profiles")
    .select("target_exam, preferences")
    .eq("id", userId)
    .maybeSingle<{ target_exam: string | null; preferences: Record<string, unknown> | null }>();
  if (readError) throwDatabaseError(readError);

  const savedExam = examSchema.safeParse(data?.target_exam);
  if ((savedExam.success && savedExam.data !== exam) || (!savedExam.success && exam !== "FCE")) return;

  const preferences = data?.preferences ?? {};
  const learn =
    preferences.learn && typeof preferences.learn === "object"
      ? (preferences.learn as Record<string, unknown>)
      : {};
  const currentLevels =
    learn.levelByLanguage && typeof learn.levelByLanguage === "object"
      ? (learn.levelByLanguage as Record<string, unknown>)
      : {};
  const language = contentLanguageForExam(exam);
  const update = supabase
    .from("profiles")
    .update({
      cefr_level: level,
      preferences: {
        ...preferences,
        learn: {
          ...learn,
          levelByLanguage: { ...currentLevels, [language]: level },
        },
      },
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);
  const { error } = savedExam.success
    ? await update.eq("target_exam", exam)
    : await update.is("target_exam", null);
  if (error) throwDatabaseError(error);
}

async function updateSession(
  admin: ReturnType<typeof createAdminClient>,
  row: SessionRow,
  userId: string,
  exam: Exam,
  values: Record<string, unknown>,
): Promise<void> {
  const { data, error } = await admin
    .from("placement_sessions")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", row.id)
    .eq("user_id", userId)
    .eq("exam", exam)
    .eq("updated_at", row.updated_at)
    .select("id")
    .maybeSingle<{ id: string }>();
  if (error) throwDatabaseError(error);
  if (!data) throw new Error("This assessment changed in another tab. Refresh to continue.");
}

async function readActiveSession(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
  exam: Exam,
): Promise<SessionRow | null> {
  const { data, error } = await admin
    .from("placement_sessions")
    .select("id, exam, state, result, mistake_log, status, created_at, updated_at")
    .eq("user_id", userId)
    .eq("exam", exam)
    .eq("status", "in_progress")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<SessionRow>();
  if (error) throwDatabaseError(error);
  return data;
}

async function createSession(
  admin: ReturnType<typeof createAdminClient>,
  userId: string,
  exam: Exam,
  state: AdaptiveState,
): Promise<SessionRow> {
  const { data, error } = await admin
    .from("placement_sessions")
    .insert({ user_id: userId, exam, state })
    .select("id, exam, state, result, mistake_log, status, created_at, updated_at")
    .single<SessionRow>();
  if (data) return data;
  if (isUniqueViolation(error)) {
    const active = await readActiveSession(admin, userId, exam);
    if (active) return active;
  }
  throwDatabaseError(error);
}

async function stepFromActiveSession(
  admin: ReturnType<typeof createAdminClient>,
  row: SessionRow,
  userId: string,
  exam: Exam,
): Promise<PlacementStep> {
  const items = placementItemsForExam(exam);
  const { state, recovered } = coerceState(row.state, exam);
  const question = pickNext(state, items);

  if (recovered) {
    if (!question) throw new Error("Could not recover the assessment state.");
    await updateSession(admin, row, userId, exam, { state, result: null, status: "in_progress" });
    return placementStep(row.id, exam, question, null);
  }
  if (question) return placementStep(row.id, exam, question, null);

  const result = scoreAdaptive({ ...state, finished: true });
  await updateSession(admin, row, userId, exam, {
    state: { ...state, finished: true },
    result,
    status: "completed",
  });
  return placementStep(row.id, exam, null, result);
}

export async function startOrResumePlacementAction(
  requestedExam?: string,
): Promise<PlacementStep | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError) throw claimsError;
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const exam = await targetExam(supabase, userId, requestedExam);
    const admin = createAdminClient();
    const { data: existing, error } = await admin
      .from("placement_sessions")
      .select("id, exam, state, result, mistake_log, status, created_at, updated_at")
      .eq("user_id", userId)
      .eq("exam", exam)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle<SessionRow>();
    if (error) throwDatabaseError(error);

    if (existing?.status === "completed") {
      const result = placementResultSchema.safeParse(existing.result);
      if (result.success) {
        await writeLevelIfCurrentTarget(supabase, userId, exam, result.data.level);
        return placementStep(existing.id, exam, null, result.data);
      }
    }
    if (existing?.status === "in_progress") {
      const step = await stepFromActiveSession(admin, existing, userId, exam);
      if (step.result) await writeLevelIfCurrentTarget(supabase, userId, exam, step.result.level);
      return step;
    }

    const state = freshState(exam);
    const created = await createSession(admin, userId, exam, state);
    return stepFromActiveSession(admin, created, userId, exam);
  } catch (error) {
    return { error: safeActionError(error, "Could not start the assessment.") };
  }
}

const answerSchema = z.object({
  sessionId: z.string().uuid(),
  itemId: z.string().min(1).max(40),
  choice: z.string().min(1).max(500),
});

export async function answerPlacementAction(
  input: z.infer<typeof answerSchema>,
): Promise<PlacementStep | { error: string }> {
  const parsed = answerSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid answer." };

  try {
    const supabase = await createClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError) throw claimsError;
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const admin = createAdminClient();
    const { data: row, error } = await admin
      .from("placement_sessions")
      .select("id, exam, state, result, mistake_log, status, created_at, updated_at")
      .eq("id", parsed.data.sessionId)
      .eq("user_id", userId)
      .maybeSingle<SessionRow>();
    if (error) throwDatabaseError(error);
    if (!row) return { error: "Assessment not found." };

    const parsedExam = examSchema.safeParse(row.exam);
    if (!parsedExam.success) return { error: "Assessment exam is invalid." };
    const exam = parsedExam.data;
    if (row.status === "completed") {
      const result = placementResultSchema.safeParse(row.result);
      if (!result.success) return { error: "The saved assessment result is invalid." };
      await writeLevelIfCurrentTarget(supabase, userId, exam, result.data.level);
      return placementStep(row.id, exam, null, result.data);
    }
    if (row.status !== "in_progress") return { error: "Assessment is no longer active." };

    const items = placementItemsForExam(exam);
    const { state, recovered } = coerceState(row.state, exam);
    if (recovered) {
      await updateSession(admin, row, userId, exam, { state, result: null, status: "in_progress" });
      return placementStep(row.id, exam, pickNext(state, items), null);
    }

    const expected = pickNext(state, items);
    if (!expected || expected.id !== parsed.data.itemId || !expected.options.includes(parsed.data.choice)) {
      return { error: "This question is no longer current. Refresh to continue." };
    }

    const item = items.find((candidate) => candidate.id === expected.id);
    if (!item) return { error: "Invalid answer." };

    const next = recordAnswer(state, item, parsed.data.choice, items);
    const mistakeLog = updateStandaloneMistakeLog({
      currentLog: placementMistakeLogEntries({
        currentLog: row.mistake_log,
        rawExam: exam,
        state: row.state,
        occurredAt: row.created_at,
      }),
      itemKey: item.id,
      userAnswer: parsed.data.choice,
      correctAnswer: item.answer,
      accepted: parsed.data.choice.trim() === item.answer,
    });
    const question = pickNext(next, items);
    if (question && !next.finished) {
      await updateSession(admin, row, userId, exam, { state: next, mistake_log: mistakeLog });
      return placementStep(row.id, exam, question, null);
    }

    const result = scoreAdaptive({ ...next, finished: true });
    await updateSession(admin, row, userId, exam, {
      state: { ...next, finished: true },
      result,
      mistake_log: mistakeLog,
      status: "completed",
    });
    await writeLevelIfCurrentTarget(supabase, userId, exam, result.level);
    revalidatePath("/dashboard");
    revalidatePath("/settings");
    return placementStep(row.id, exam, null, result);
  } catch (error) {
    return { error: safeActionError(error, "Could not save your answer.") };
  }
}

export async function retakePlacementAction(
  requestedExam?: string,
): Promise<PlacementStep | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
    if (claimsError) throw claimsError;
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const exam = await targetExam(supabase, userId, requestedExam);
    const admin = createAdminClient();
    const { error: abandonError } = await admin
      .from("placement_sessions")
      .update({ status: "abandoned", updated_at: new Date().toISOString() })
      .eq("user_id", userId)
      .eq("exam", exam)
      .eq("status", "in_progress");
    if (abandonError) throwDatabaseError(abandonError);

    const state = freshState(exam);
    const created = await createSession(admin, userId, exam, state);
    return stepFromActiveSession(admin, created, userId, exam);
  } catch (error) {
    return { error: safeActionError(error, "Could not start a new assessment.") };
  }
}
