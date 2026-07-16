"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { generateExercise } from "@/lib/exercises/generate";
import { generateListening } from "@/lib/listening/generate";
import { generateSpeaking } from "@/lib/speaking/generate";
import { exerciseSchema, examSchema, type Exam, type Exercise } from "@/lib/exercises/types";
import { persistAttempt } from "@/lib/exercises/persistAttempt";
import { submitWritingAction } from "@/actions/writing";
import { runWithConcurrency } from "@/lib/concurrency";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";
import { safeActionError } from "@/lib/errors";
import { mockPapers, customTestPaper } from "@/lib/mock/papers";
import { isListeningSlug, isSpeakingSlug } from "@/lib/exams/slugs";
import {
  customTestDefinitionSchema,
  mockSessionDefinitionSchema,
  mockSessionProgressSchema,
  mockTemplateSchema,
  type MockPaperDefinition,
  type MockSessionDefinition,
  type MockSessionProgress,
  type MockSessionStatus,
  type MockSessionView,
} from "@/lib/mock/types";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

const GEN_CONCURRENCY = 4;

function stampDeadline(timeLimitSec: number): string {
  return new Date(Date.now() + timeLimitSec * 1000).toISOString();
}

async function userIdFrom(supabase: ServerSupabase): Promise<string | null> {
  // getClaims verifies the JWT locally (no Supabase round-trip); middleware
  // already validated the session and RLS scopes every query by user.
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

async function recentExcludes(
  supabase: ServerSupabase,
  userId: string,
  exam: Exam,
): Promise<{ excludeTitles: string[]; excludeTopics: string[] }> {
  const { data: recent } = await supabase
    .from("history")
    .select("title, topic_normalized")
    .eq("user_id", userId)
    .eq("exam", exam)
    .order("created_at", { ascending: false })
    .limit(50);
  const excludeTitles = (recent ?? []).map((r) => r.title as string);
  const excludeTopics = Array.from(
    new Set((recent ?? []).map((r) => r.topic_normalized as string)),
  );
  return { excludeTitles, excludeTopics };
}

// Generate every part of a paper in parallel. Results are index-aligned with
// `paper.parts` so the runner can pair each exercise with its part.
async function generatePaper(
  exam: Exam,
  paper: MockPaperDefinition,
  excludeTitles: string[],
  excludeTopics: string[],
): Promise<Exercise[]> {
  return runWithConcurrency(paper.parts, GEN_CONCURRENCY, async (p) => {
    if (isListeningSlug(p.part)) {
      return exerciseSchema.parse(
        await generateListening(p.part, { exam, excludeTitles, excludeTopics }),
      );
    }
    if (isSpeakingSlug(p.part)) {
      return exerciseSchema.parse(
        await generateSpeaking(p.part, { exam, excludeTitles, excludeTopics }),
      );
    }
    return exerciseSchema.parse(
      await generateExercise({ exam, part: p.part, excludeTitles, excludeTopics, genre: p.genre }),
    );
  });
}

function initialProgress(papers: MockPaperDefinition[], firstExercises: Exercise[]): MockSessionProgress {
  return {
    stepIndex: 0,
    papers: papers.map((p, i) => ({
      exercises: i === 0 ? firstExercises : [],
      deadlineAt: i === 0 ? stampDeadline(p.timeLimitSec) : undefined,
      attemptIds: [],
      status: i === 0 ? "running" : "pending",
    })),
  };
}

async function insertSession(
  supabase: ServerSupabase,
  userId: string,
  definition: MockSessionDefinition,
  progress: MockSessionProgress,
): Promise<{ sessionId: string } | { error: string }> {
  const { data, error } = await supabase
    .from("sessions")
    .insert({
      user_id: userId,
      exam: definition.exam,
      template: definition.template,
      definition,
      progress,
      status: "in_progress",
    })
    .select("id")
    .single();
  if (error) return { error: safeActionError(error, "Could not start the session.") };
  return { sessionId: data.id as string };
}

export async function startMockAction(input: {
  exam: Exam;
  template: string;
}): Promise<{ sessionId: string } | { error: string }> {
  const validExam = examSchema.safeParse(input.exam);
  const validTemplate = mockTemplateSchema.safeParse(input.template);
  if (!validExam.success || !validTemplate.success || validTemplate.data === "custom") {
    return { error: "Invalid mock selection." };
  }
  try {
    const supabase = await createClient();
    const userId = await userIdFrom(supabase);
    if (!userId) return { error: "Unauthorized" };
    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    const exam = validExam.data;
    const template = validTemplate.data;
    // Rosters derive from the exam's registry parts, so every family (Cambridge,
    // IELTS, DELE, DELF, TOEFL) assembles its own paper. Guard on an empty roster
    // rather than the exam scale/language, in case a future exam offers no parts
    // for the chosen template.
    const papers = mockPapers(exam, template);
    if (papers.length === 0) {
      return { error: "Timed mocks aren't available for this exam yet." };
    }
    const { excludeTitles, excludeTopics } = await recentExcludes(supabase, userId, exam);
    const firstExercises = await generatePaper(exam, papers[0], excludeTitles, excludeTopics);

    const definition: MockSessionDefinition = { exam, template, papers };
    const progress = initialProgress(papers, firstExercises);
    return await insertSession(supabase, userId, definition, progress);
  } catch (error) {
    return { error: safeActionError(error, "Could not start the mock. Try again.") };
  }
}

export async function startCustomTestAction(input: {
  customTestId: string;
}): Promise<{ sessionId: string } | { error: string }> {
  const id = String(input.customTestId ?? "").trim();
  if (!id) return { error: "Invalid test." };
  try {
    const supabase = await createClient();
    const userId = await userIdFrom(supabase);
    if (!userId) return { error: "Unauthorized" };
    const { data: row, error } = await supabase
      .from("custom_tests")
      .select("definition")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !row) return { error: "Test not found." };

    const def = customTestDefinitionSchema.safeParse(row.definition);
    if (!def.success) return { error: "This test is malformed." };

    const exam = def.data.exam;
    const papers = customTestPaper(def.data);
    let firstExercises: Exercise[];
    if (def.data.draft) {
      // Teacher preview and published launches use the exact approved snapshot.
      // No AI call means no content drift between preview and assignment.
      firstExercises = def.data.draft.exercises.map((exercise) => exerciseSchema.parse(exercise));
    } else {
      const quota = await consumeAiQuota();
      if (!quota.allowed) return { error: quotaErrorMessage(quota) };
      const { excludeTitles, excludeTopics } = await recentExcludes(supabase, userId, exam);
      firstExercises = await generatePaper(exam, papers[0], excludeTitles, excludeTopics);
    }

    const definition: MockSessionDefinition = { exam, template: "custom", papers };
    const progress = initialProgress(papers, firstExercises);
    return await insertSession(supabase, userId, definition, progress);
  } catch (error) {
    return { error: safeActionError(error, "Could not start the test. Try again.") };
  }
}

// Launch a custom test ASSIGNED to one of the caller's classes (Phase 7). Reads
// the test via the assignment's is_assigned_to_me RLS path (the student doesn't
// own the test), enforces the deadline, and creates a session OWNED BY THE
// STUDENT. The mock's parts are saved as normal history (not tagged with the
// assignment — a multi-part mock doesn't fit the one-row-per-assignment
// gradebook), so custom-test completion shows in the student's own history, not
// the per-cell gradebook.
export async function startAssignedCustomTestAction(input: {
  assignmentId: string;
}): Promise<{ sessionId: string } | { error: string }> {
  const assignmentId = String(input.assignmentId ?? "").trim();
  if (!assignmentId) return { error: "Invalid assignment." };
  try {
    const supabase = await createClient();
    const userId = await userIdFrom(supabase);
    if (!userId) return { error: "Unauthorized" };
    const { data: assignment } = await supabase
      .from("assignments")
      .select("custom_test_id, deadline")
      .eq("id", assignmentId)
      .maybeSingle();
    if (!assignment?.custom_test_id) return { error: "Assignment not found." };
    if (assignment.deadline && Date.now() > new Date(assignment.deadline as string).getTime()) {
      return { error: "This assignment is closed." };
    }

    // No user_id filter: RLS resolves owner OR is_assigned_to_me (the member).
    const { data: row } = await supabase
      .from("custom_tests")
      .select("definition")
      .eq("id", assignment.custom_test_id)
      .maybeSingle();
    if (!row) return { error: "Test not found." };

    const def = customTestDefinitionSchema.safeParse(row.definition);
    if (!def.success) return { error: "This test is malformed." };
    if (def.data.draft && def.data.draft.status !== "published") {
      return { error: "This AI-generated exam has not been approved by the teacher." };
    }

    const exam = def.data.exam;
    const papers = customTestPaper(def.data);
    let firstExercises: Exercise[];
    if (def.data.draft) {
      firstExercises = def.data.draft.exercises.map((exercise) => exerciseSchema.parse(exercise));
    } else {
      const quota = await consumeAiQuota();
      if (!quota.allowed) return { error: quotaErrorMessage(quota) };
      const { excludeTitles, excludeTopics } = await recentExcludes(supabase, userId, exam);
      firstExercises = await generatePaper(exam, papers[0], excludeTitles, excludeTopics);
    }

    const definition: MockSessionDefinition = { exam, template: "custom", papers };
    const progress = initialProgress(papers, firstExercises);
    return await insertSession(supabase, userId, definition, progress);
  } catch (error) {
    return { error: safeActionError(error, "Could not start the test. Try again.") };
  }
}

export async function getMockSessionAction(input: {
  sessionId: string;
}): Promise<MockSessionView | { error: string }> {
  const id = String(input.sessionId ?? "").trim();
  if (!id) return { error: "Session not found." };
  try {
    const supabase = await createClient();
    const userId = await userIdFrom(supabase);
    if (!userId) return { error: "Unauthorized" };

    const { data: row, error } = await supabase
      .from("sessions")
      .select("id, exam, status, definition, progress")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !row) return { error: "Session not found." };

    const def = mockSessionDefinitionSchema.safeParse(row.definition);
    const prog = mockSessionProgressSchema.safeParse(row.progress);
    if (!def.success || !prog.success) return { error: "Session is malformed." };

    return {
      id: row.id as string,
      exam: row.exam as string,
      template: def.data.template,
      status: row.status as MockSessionStatus,
      definition: def.data,
      progress: prog.data,
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not load the session.") };
  }
}

const answersByPartSchema = z.record(z.string(), z.record(z.string(), z.string()));

// Advance the session to the next paper (generating it) or finish it. Shared by
// the auto/writing submit path and the speaking record path.
async function advanceSession(
  supabase: ServerSupabase,
  userId: string,
  sessionId: string,
  def: MockSessionDefinition,
  prog: MockSessionProgress,
): Promise<{ done: boolean } | { error: string }> {
  const nextIndex = prog.stepIndex + 1;
  let done = false;
  if (nextIndex < def.papers.length) {
    prog.stepIndex = nextIndex;
    const nextPaper = def.papers[nextIndex];
    const { excludeTitles, excludeTopics } = await recentExcludes(supabase, userId, def.exam);
    const nextExercises = await generatePaper(def.exam, nextPaper, excludeTitles, excludeTopics);
    prog.papers[nextIndex] = {
      exercises: nextExercises,
      deadlineAt: stampDeadline(nextPaper.timeLimitSec),
      attemptIds: [],
      status: "running",
    };
  } else {
    done = true;
  }

  const status: MockSessionStatus = done ? "submitted" : "in_progress";
  const { error } = await supabase
    .from("sessions")
    .update({ progress: prog, status, updated_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("user_id", userId);
  if (error) return { error: safeActionError(error, "Could not advance the session.") };

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/history");
  revalidatePath("/dashboard/mistakes");
  return { done };
}

const elapsedByPartSchema = z.record(z.string(), z.number()).optional();

export async function submitMockPaperAction(input: {
  sessionId: string;
  answersByPart: Record<string, Record<string, string>>;
  elapsedByPart?: Record<string, number>;
}): Promise<{ done: boolean; sessionId: string } | { error: string }> {
  const id = String(input.sessionId ?? "").trim();
  const parsedAnswers = answersByPartSchema.safeParse(input.answersByPart ?? {});
  const parsedElapsed = elapsedByPartSchema.safeParse(input.elapsedByPart);
  if (!id || !parsedAnswers.success) return { error: "Invalid submission." };
  const elapsedByPart = parsedElapsed.success ? parsedElapsed.data ?? {} : {};

  try {
    const supabase = await createClient();
    const userId = await userIdFrom(supabase);
    if (!userId) return { error: "Unauthorized" };
    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    const { data: row, error } = await supabase
      .from("sessions")
      .select("id, status, definition, progress")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !row) return { error: "Session not found." };
    if (row.status !== "in_progress") return { error: "This sitting is already finished." };

    const defParsed = mockSessionDefinitionSchema.safeParse(row.definition);
    const progParsed = mockSessionProgressSchema.safeParse(row.progress);
    if (!defParsed.success || !progParsed.success) return { error: "Session is malformed." };
    const def = defParsed.data;
    const prog = progParsed.data;

    const paper = def.papers[prog.stepIndex];
    const paperProgress = prog.papers[prog.stepIndex];
    if (!paper || !paperProgress) return { error: "Session step is out of range." };

    const attemptIds: string[] = [];
    for (let k = 0; k < paper.parts.length; k++) {
      const part = paper.parts[k];
      const exercise = paperProgress.exercises[k];
      if (!exercise) continue;
      // Speaking parts are graded live client-side and attached via
      // recordSpeakingAttemptsAction — never scored here.
      if (isSpeakingSlug(part.part)) continue;

      const answers = parsedAnswers.data[part.part] ?? {};
      if (part.part.startsWith("writing_")) {
        const essay = String(answers.essay ?? "");
        if (essay.trim().length === 0) continue;
        const res = await submitWritingAction({ exercise, essayText: essay });
        if (!("error" in res)) attemptIds.push(res.id);
      } else {
        const res = await persistAttempt({
          supabase,
          userId,
          exercise,
          userAnswers: answers,
          elapsedSec: elapsedByPart[part.part],
        });
        if (!("error" in res)) attemptIds.push(res.id);
      }
    }

    paperProgress.attemptIds = attemptIds;
    paperProgress.status = "done";

    const advanced = await advanceSession(supabase, userId, id, def, prog);
    if ("error" in advanced) return advanced;
    return { done: advanced.done, sessionId: id };
  } catch (error) {
    return { error: safeActionError(error, "Could not submit the paper. Try again.") };
  }
}

export async function recordSpeakingAttemptsAction(input: {
  sessionId: string;
  attemptIds: string[];
}): Promise<{ done: boolean } | { error: string }> {
  const id = String(input.sessionId ?? "").trim();
  if (!id) return { error: "Session not found." };
  const ids = (input.attemptIds ?? []).map((x) => String(x ?? "").trim()).filter(Boolean).slice(0, 8);

  try {
    const supabase = await createClient();
    const userId = await userIdFrom(supabase);
    if (!userId) return { error: "Unauthorized" };

    const { data: row, error } = await supabase
      .from("sessions")
      .select("id, status, definition, progress")
      .eq("id", id)
      .eq("user_id", userId)
      .maybeSingle();
    if (error || !row) return { error: "Session not found." };
    if (row.status !== "in_progress") return { error: "This sitting is already finished." };

    const defParsed = mockSessionDefinitionSchema.safeParse(row.definition);
    const progParsed = mockSessionProgressSchema.safeParse(row.progress);
    if (!defParsed.success || !progParsed.success) return { error: "Session is malformed." };
    const def = defParsed.data;
    const prog = progParsed.data;

    const paper = def.papers[prog.stepIndex];
    const paperProgress = prog.papers[prog.stepIndex];
    if (!paper || !paperProgress || paper.kind !== "speaking") {
      return { error: "Current paper is not a speaking paper." };
    }

    // Keep only ids that are genuinely this user's history rows.
    let validIds = ids;
    if (ids.length > 0) {
      const { data: owned } = await supabase
        .from("history")
        .select("id")
        .eq("user_id", userId)
        .in("id", ids);
      const ownedSet = new Set((owned ?? []).map((r) => r.id as string));
      validIds = ids.filter((x) => ownedSet.has(x));
    }

    paperProgress.attemptIds = validIds;
    paperProgress.status = "done";

    const advanced = await advanceSession(supabase, userId, id, def, prog);
    if ("error" in advanced) return advanced;
    return { done: advanced.done };
  } catch (error) {
    return { error: safeActionError(error, "Could not record the speaking results.") };
  }
}

export async function abandonMockAction(input: {
  sessionId: string;
}): Promise<{ ok: boolean } | { error: string }> {
  const id = String(input.sessionId ?? "").trim();
  if (!id) return { error: "Session not found." };
  try {
    const supabase = await createClient();
    const userId = await userIdFrom(supabase);
    if (!userId) return { error: "Unauthorized" };
    await supabase
      .from("sessions")
      .update({ status: "abandoned", updated_at: new Date().toISOString() })
      .eq("id", id)
      .eq("user_id", userId);
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not end the session.") };
  }
}
