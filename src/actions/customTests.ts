"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";
import { generateExercise } from "@/lib/exercises/generate";
import { generateListening } from "@/lib/listening/generate";
import { runWithConcurrency } from "@/lib/concurrency";
import { consumeAiQuota, quotaErrorMessage } from "@/lib/security/rateLimit";
import { isListeningSlug, isSpeakingSlug } from "@/lib/exams/slugs";
import { examSupportsPart } from "@/lib/exams/registry";
import { isWritingPart } from "@/lib/exercises/writing";
import { itemKeysForExercise } from "@/lib/exercises/itemDetails";
import {
  exerciseSchema,
  partIdByType,
  partSchema,
  type Exercise,
  type PartId,
} from "@/lib/exercises/types";
import {
  applyQuestionEdit,
  examDraftFeedbackSchema,
  examDraftMetaSchema,
  examDraftSettingsSchema,
  mergeRegeneratedQuestions,
  questionCountForParts,
  questionRef,
  splitQuestionRef,
  supportsIndependentQuestionRegeneration,
  validateExamDraft,
  validationPassed,
  type ExamDraftFeedback,
  type ExamDraftMeta,
  type ExamDraftSettings,
} from "@/lib/mock/examDrafts";
import { customTestDefinitionSchema, type CustomTestDefinition } from "@/lib/mock/types";

type ServerSupabase = Awaited<ReturnType<typeof createClient>>;

const saveSchema = z.object({
  name: z.string().trim().min(1).max(80),
  definition: customTestDefinitionSchema,
});

const generateDraftSchema = z.object({
  name: z.string().trim().min(1).max(80),
  settings: examDraftSettingsSchema,
});

const regenerateDraftSchema = z.object({
  id: z.string().uuid(),
  selectedParts: z.array(partSchema).max(13).default([]),
  selectedQuestions: z.array(z.string().min(3).max(120)).max(120).default([]),
  feedback: examDraftFeedbackSchema.default({ reasons: [], note: "" }),
});

const editQuestionSchema = z.object({
  id: z.string().uuid(),
  part: partSchema,
  itemKey: z.string().trim().min(1).max(40),
  prompt: z.string().trim().min(1).max(1000),
  correctAnswer: z.string().trim().min(1).max(300),
});

export interface SavedCustomTest {
  id: string;
  name: string;
  definition: CustomTestDefinition;
  createdAt: string;
  draft?: ExamDraftMeta;
}

async function userId(supabase: ServerSupabase): Promise<string | null> {
  const { data } = await supabase.auth.getClaims();
  return data?.claims.sub ?? null;
}

async function ownedDefinition(
  supabase: ServerSupabase,
  uid: string,
  id: string,
): Promise<{ id: string; name: string; definition: CustomTestDefinition } | null> {
  const { data } = await supabase
    .from("custom_tests")
    .select("id, name, definition")
    .eq("id", id)
    .eq("user_id", uid)
    .maybeSingle();
  if (!data) return null;
  const parsed = customTestDefinitionSchema.safeParse(data.definition);
  return parsed.success
    ? { id: data.id as string, name: data.name as string, definition: parsed.data }
    : null;
}

async function assertOwnedClass(
  supabase: ServerSupabase,
  uid: string,
  classId: string | undefined,
) {
  if (!classId) return true;
  const { data } = await supabase
    .from("classes")
    .select("id")
    .eq("id", classId)
    .eq("teacher_id", uid)
    .is("archived_at", null)
    .maybeSingle();
  return Boolean(data);
}

async function nextVersion(
  supabase: ServerSupabase,
  uid: string,
  seriesId: string,
  currentVersion: number,
) {
  const { data } = await supabase
    .from("custom_tests")
    .select("definition")
    .eq("user_id", uid)
    .order("created_at", { ascending: false })
    .limit(250);
  let highest = currentVersion;
  for (const row of data ?? []) {
    const parsed = customTestDefinitionSchema.safeParse(row.definition);
    const draft = parsed.success ? parsed.data.draft : undefined;
    if (draft?.seriesId === seriesId) highest = Math.max(highest, draft.version);
  }
  return highest + 1;
}

function draftGuidance(settings: ExamDraftSettings, feedback?: ExamDraftFeedback) {
  const difficulty = {
    support: "Use the gentler end of the selected exam level. Prefer direct wording and confidence-building distractors.",
    standard: "Use the normal difficulty and authentic wording for the selected exam level.",
    stretch: "Use the more demanding end of the selected exam level without exceeding that level.",
  }[settings.difficulty];
  const feedbackLabels: Record<ExamDraftFeedback["reasons"][number], string> = {
    too_easy: "The previous version was too easy.",
    too_difficult: "The previous version was too difficult.",
    wrong_topics: "The previous version used the wrong topics.",
    too_repetitive: "The previous version was too repetitive.",
    poor_variety: "The previous version had poor exercise variety.",
    too_short: "The previous version felt too short.",
    too_long: "The previous version felt too long.",
    unclear_questions: "The previous version contained incorrect or unclear questions.",
    other: "The teacher supplied other feedback.",
  };
  return [
    difficulty,
    settings.topics.length
      ? `Use these requested topics or skills where they fit naturally: ${settings.topics.join(", ")}.`
      : "Use varied age-appropriate school, work, culture, and everyday-life topics.",
    settings.targetFormat === "class_quiz"
      ? "Keep the tone suitable for a classroom quiz while preserving the selected exam task shape."
      : "Match the selected official exam style closely.",
    feedback?.reasons.length
      ? `Improve on the rejected version: ${feedback.reasons.map((reason) => feedbackLabels[reason]).join(" ")}`
      : null,
    feedback?.note ? `Teacher note: ${feedback.note}` : null,
    "Every scored item must have exactly one clear correct answer.",
  ]
    .filter((line): line is string => Boolean(line))
    .join("\n");
}

async function recentExcludes(supabase: ServerSupabase, uid: string, exam: string) {
  const { data } = await supabase
    .from("history")
    .select("title, topic_normalized")
    .eq("user_id", uid)
    .eq("exam", exam)
    .order("created_at", { ascending: false })
    .limit(50);
  return {
    excludeTitles: (data ?? []).map((row) => String(row.title ?? "")).filter(Boolean),
    excludeTopics: Array.from(
      new Set((data ?? []).map((row) => String(row.topic_normalized ?? "")).filter(Boolean)),
    ),
  };
}

async function generatePart(input: {
  settings: ExamDraftSettings;
  part: PartId;
  excludes: { excludeTitles: string[]; excludeTopics: string[] };
  feedback?: ExamDraftFeedback;
}) {
  const teacherGuidance = draftGuidance(input.settings, input.feedback);
  if (isListeningSlug(input.part)) {
    return exerciseSchema.parse(
      await generateListening(input.part, {
        exam: input.settings.exam,
        ...input.excludes,
        teacherGuidance,
      }),
    );
  }
  return exerciseSchema.parse(
    await generateExercise({
      exam: input.settings.exam,
      part: input.part,
      ...input.excludes,
      teacherGuidance,
    }),
  );
}

async function insertDraftVersion(input: {
  supabase: ServerSupabase;
  uid: string;
  name: string;
  definition: Omit<CustomTestDefinition, "draft">;
  draft: ExamDraftMeta;
}) {
  const definition = customTestDefinitionSchema.parse({ ...input.definition, draft: input.draft });
  const { data, error } = await input.supabase
    .from("custom_tests")
    .insert({ user_id: input.uid, name: input.name, definition })
    .select("id, created_at")
    .single();
  if (error) return { error: safeActionError(error, "Could not save this exam version.") } as const;
  revalidatePath("/practice/builder");
  return {
    test: {
      id: data.id as string,
      name: input.name,
      definition,
      draft: definition.draft,
      createdAt: data.created_at as string,
    } satisfies SavedCustomTest,
  } as const;
}

function normalizeDraftSettings(settings: ExamDraftSettings): ExamDraftSettings {
  const parts = Array.from(new Set(settings.parts));
  return {
    ...settings,
    parts,
    questionTarget: questionCountForParts(parts),
  };
}

function draftPartsAreSupported(settings: ExamDraftSettings) {
  return settings.parts.every(
    (part) =>
      examSupportsPart(settings.exam, part) &&
      !isSpeakingSlug(part) &&
      !isWritingPart(part),
  );
}

export async function generateCustomTestDraftAction(input: {
  name: string;
  settings: ExamDraftSettings;
}): Promise<{ test: SavedCustomTest } | { error: string }> {
  const parsed = generateDraftSchema.safeParse(input);
  if (!parsed.success) return { error: "Check the exam name, sections, and duration." };
  const settings = normalizeDraftSettings(parsed.data.settings);
  if (!draftPartsAreSupported(settings)) {
    return { error: "Draft exams currently support auto-graded reading, language, and listening sections." };
  }
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    if (!(await assertOwnedClass(supabase, uid, settings.classId))) {
      return { error: "That class is not available." };
    }
    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    const excludes = await recentExcludes(supabase, uid, settings.exam);
    const exercises = await runWithConcurrency(settings.parts, 4, (part) =>
      generatePart({ settings, part, excludes }),
    );
    const validation = validateExamDraft({ settings, exercises });
    if (!validationPassed(validation)) {
      const failed = validation.find((check) => !check.passed);
      return { error: failed?.detail ?? "The generated draft did not pass validation. Try again." };
    }

    const draft: ExamDraftMeta = examDraftMetaSchema.parse({
      seriesId: randomUUID(),
      version: 1,
      status: "draft",
      settings,
      exercises,
      lockedQuestions: [],
      validation,
    });
    return await insertDraftVersion({
      supabase,
      uid,
      name: parsed.data.name,
      definition: { exam: settings.exam, parts: settings.parts.map((part) => ({ part })) },
      draft,
    });
  } catch (error) {
    return { error: safeActionError(error, "Could not generate the exam draft. Try again.") };
  }
}

export async function regenerateCustomTestDraftAction(input: {
  id: string;
  selectedParts?: PartId[];
  selectedQuestions?: string[];
  feedback?: ExamDraftFeedback;
}): Promise<{ test: SavedCustomTest } | { error: string }> {
  const parsed = regenerateDraftSchema.safeParse(input);
  if (!parsed.success) return { error: "Choose valid questions or sections to regenerate." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    const current = await ownedDefinition(supabase, uid, parsed.data.id);
    const currentDraft = current?.definition.draft;
    if (!current || !currentDraft) return { error: "Draft version not found." };
    const quota = await consumeAiQuota();
    if (!quota.allowed) return { error: quotaErrorMessage(quota) };

    const byPart = new Map(
      currentDraft.exercises.map((exercise) => [partIdByType[exercise.type], exercise]),
    );
    const questionGroups = new Map<PartId, string[]>();
    for (const ref of parsed.data.selectedQuestions) {
      const question = splitQuestionRef(ref);
      if (!question || !byPart.has(question.part)) continue;
      questionGroups.set(question.part, [...(questionGroups.get(question.part) ?? []), question.itemKey]);
    }
    const requestedParts = new Set(parsed.data.selectedParts);
    const regenerateAll = requestedParts.size === 0 && questionGroups.size === 0;
    const locked = new Set(currentDraft.lockedQuestions);
    const excludes = await recentExcludes(supabase, uid, currentDraft.settings.exam);
    const nextExercises: Exercise[] = [];
    let changed = 0;

    for (const part of currentDraft.settings.parts) {
      const previous = byPart.get(part);
      if (!previous) return { error: `The ${part} section is missing.` };
      const selectedKeys = questionGroups.get(part) ?? [];
      const partRequested = regenerateAll || requestedParts.has(part) || selectedKeys.length > 0;
      if (!partRequested) {
        nextExercises.push(previous);
        continue;
      }
      const partLocks = currentDraft.lockedQuestions
        .map(splitQuestionRef)
        .filter((ref): ref is { part: PartId; itemKey: string } => Boolean(ref && ref.part === part));
      if (selectedKeys.some((key) => locked.has(questionRef(part, key)))) {
        return { error: "Unlock selected questions before regenerating them." };
      }

      const replacement = await generatePart({
        settings: currentDraft.settings,
        part,
        excludes,
        feedback: parsed.data.feedback,
      });
      if (supportsIndependentQuestionRegeneration(previous)) {
        const keysToReplace = selectedKeys.length
          ? selectedKeys
          : itemKeysForExercise(previous).filter((key) => !locked.has(questionRef(part, key)));
        if (keysToReplace.length === 0) {
          nextExercises.push(previous);
          continue;
        }
        nextExercises.push(
          mergeRegeneratedQuestions({ previous, replacement, selectedKeys: keysToReplace }),
        );
        changed += 1;
      } else if (partLocks.length > 0) {
        // Shared-passage/transcript tasks cannot safely mix old and new items.
        // Preserve the whole section so the item lock remains truthful.
        nextExercises.push(previous);
      } else {
        nextExercises.push(replacement);
        changed += 1;
      }
    }
    if (changed === 0) {
      return { error: "Nothing could be regenerated because the selected sections contain locked shared-context questions." };
    }

    const validation = validateExamDraft({
      settings: currentDraft.settings,
      exercises: nextExercises,
      lockedQuestions: currentDraft.lockedQuestions,
      previousExercises: currentDraft.exercises,
    });
    if (!validationPassed(validation)) {
      const failed = validation.find((check) => !check.passed);
      return { error: failed?.detail ?? "The replacement version did not pass validation." };
    }
    const version = await nextVersion(
      supabase,
      uid,
      currentDraft.seriesId,
      currentDraft.version,
    );
    const nextDraft = examDraftMetaSchema.parse({
      ...currentDraft,
      version,
      status: "draft",
      exercises: nextExercises,
      feedback: parsed.data.feedback,
      validation,
      previousVersionId: current.id,
      publishedAt: undefined,
    });
    return await insertDraftVersion({
      supabase,
      uid,
      name: current.name,
      definition: {
        exam: current.definition.exam,
        parts: current.definition.parts,
        topic: current.definition.topic,
      },
      draft: nextDraft,
    });
  } catch (error) {
    return { error: safeActionError(error, "Could not regenerate this draft. Try again.") };
  }
}

export async function saveEditedDraftQuestionAction(input: {
  id: string;
  part: PartId;
  itemKey: string;
  prompt: string;
  correctAnswer: string;
}): Promise<{ test: SavedCustomTest } | { error: string }> {
  const parsed = editQuestionSchema.safeParse(input);
  if (!parsed.success) return { error: "Add a clear question and correct answer." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    const current = await ownedDefinition(supabase, uid, parsed.data.id);
    const currentDraft = current?.definition.draft;
    if (!current || !currentDraft) return { error: "Draft version not found." };
    const index = currentDraft.exercises.findIndex(
      (exercise) => partIdByType[exercise.type] === parsed.data.part,
    );
    if (index < 0) return { error: "Question not found." };
    const exercises = [...currentDraft.exercises];
    exercises[index] = applyQuestionEdit({
      exercise: exercises[index],
      itemKey: parsed.data.itemKey,
      prompt: parsed.data.prompt,
      correctAnswer: parsed.data.correctAnswer,
    });
    const validation = validateExamDraft({
      settings: currentDraft.settings,
      exercises,
      lockedQuestions: currentDraft.lockedQuestions,
      previousExercises: currentDraft.exercises,
    });
    if (!validationPassed(validation)) {
      const failed = validation.find((check) => !check.passed);
      return { error: failed?.detail ?? "The edited question did not pass validation." };
    }
    const version = await nextVersion(supabase, uid, currentDraft.seriesId, currentDraft.version);
    const draft = examDraftMetaSchema.parse({
      ...currentDraft,
      version,
      status: "draft",
      exercises,
      validation,
      previousVersionId: current.id,
      publishedAt: undefined,
    });
    return await insertDraftVersion({
      supabase,
      uid,
      name: current.name,
      definition: {
        exam: current.definition.exam,
        parts: current.definition.parts,
        topic: current.definition.topic,
      },
      draft,
    });
  } catch (error) {
    return { error: safeActionError(error, "Could not save the edited question.") };
  }
}

export async function updateCustomTestLocksAction(input: {
  id: string;
  lockedQuestions: string[];
}): Promise<{ ok: true } | { error: string }> {
  const parsed = z
    .object({ id: z.string().uuid(), lockedQuestions: z.array(z.string().min(3).max(120)).max(120) })
    .safeParse(input);
  if (!parsed.success) return { error: "Invalid question locks." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    const current = await ownedDefinition(supabase, uid, parsed.data.id);
    const draft = current?.definition.draft;
    if (!current || !draft) return { error: "Draft version not found." };
    const validRefs = new Set(
      draft.exercises.flatMap((exercise) => {
        const part = partIdByType[exercise.type];
        return itemKeysForExercise(exercise).map((key) => questionRef(part, key));
      }),
    );
    const lockedQuestions = Array.from(new Set(parsed.data.lockedQuestions)).filter((ref) => validRefs.has(ref));
    const validation = validateExamDraft({
      settings: draft.settings,
      exercises: draft.exercises,
      lockedQuestions,
      previousExercises: draft.exercises,
    });
    const definition = customTestDefinitionSchema.parse({
      ...current.definition,
      draft: { ...draft, lockedQuestions, validation },
    });
    const { error } = await supabase
      .from("custom_tests")
      .update({ definition, updated_at: new Date().toISOString() })
      .eq("id", current.id)
      .eq("user_id", uid);
    if (error) return { error: safeActionError(error, "Could not save question locks.") };
    revalidatePath("/practice/builder");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not save question locks.") };
  }
}

export async function restoreCustomTestVersionAction(input: {
  id: string;
}): Promise<{ test: SavedCustomTest } | { error: string }> {
  const id = z.string().uuid().safeParse(input.id);
  if (!id.success) return { error: "Version not found." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    const source = await ownedDefinition(supabase, uid, id.data);
    const sourceDraft = source?.definition.draft;
    if (!source || !sourceDraft) return { error: "Version not found." };
    const version = await nextVersion(supabase, uid, sourceDraft.seriesId, sourceDraft.version);
    const draft = examDraftMetaSchema.parse({
      ...sourceDraft,
      version,
      status: "draft",
      previousVersionId: source.id,
      publishedAt: undefined,
    });
    return await insertDraftVersion({
      supabase,
      uid,
      name: source.name,
      definition: {
        exam: source.definition.exam,
        parts: source.definition.parts,
        topic: source.definition.topic,
      },
      draft,
    });
  } catch (error) {
    return { error: safeActionError(error, "Could not restore this version.") };
  }
}

export async function publishCustomTestDraftAction(input: {
  id: string;
  classId?: string;
}): Promise<{ ok: true; assigned: boolean } | { error: string }> {
  const parsed = z
    .object({ id: z.string().uuid(), classId: z.string().uuid().optional() })
    .safeParse(input);
  if (!parsed.success) return { error: "Draft version not found." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    const current = await ownedDefinition(supabase, uid, parsed.data.id);
    const draft = current?.definition.draft;
    if (!current || !draft) return { error: "Draft version not found." };
    if (!validationPassed(draft.validation)) return { error: "Resolve validation issues before publishing." };
    if (!(await assertOwnedClass(supabase, uid, parsed.data.classId))) {
      return { error: "That class is not available." };
    }
    const definition = customTestDefinitionSchema.parse({
      ...current.definition,
      draft: { ...draft, status: "published", publishedAt: new Date().toISOString() },
    });
    const { error } = await supabase
      .from("custom_tests")
      .update({ definition, updated_at: new Date().toISOString() })
      .eq("id", current.id)
      .eq("user_id", uid);
    if (error) return { error: safeActionError(error, "Could not publish this exam.") };

    let assigned = false;
    if (parsed.data.classId) {
      const { error: assignmentError } = await supabase.from("assignments").insert({
        class_id: parsed.data.classId,
        custom_test_id: current.id,
        deadline: null,
      });
      if (assignmentError) {
        return { error: safeActionError(assignmentError, "Exam published, but it could not be assigned.") };
      }
      assigned = true;
    }
    revalidatePath("/practice/builder");
    revalidatePath("/classes");
    if (parsed.data.classId) revalidatePath(`/classes/${parsed.data.classId}`);
    return { ok: true, assigned };
  } catch (error) {
    return { error: safeActionError(error, "Could not publish this exam.") };
  }
}

export async function saveCustomTestAction(input: {
  name: string;
  definition: CustomTestDefinition;
}): Promise<{ id: string } | { error: string }> {
  const parsed = saveSchema.safeParse(input);
  if (!parsed.success) return { error: "Give the test a name and at least one part." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    const { data, error } = await supabase
      .from("custom_tests")
      .insert({ user_id: uid, name: parsed.data.name, definition: parsed.data.definition })
      .select("id")
      .single();
    if (error) return { error: safeActionError(error, "Could not save the test.") };
    revalidatePath("/practice/builder");
    return { id: data.id as string };
  } catch (error) {
    return { error: safeActionError(error, "Could not save the test. Try again.") };
  }
}

export async function listCustomTestsAction(): Promise<
  { tests: SavedCustomTest[] } | { error: string }
> {
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    const { data, error } = await supabase
      .from("custom_tests")
      .select("id, name, definition, created_at")
      .eq("user_id", uid)
      .order("created_at", { ascending: false });
    if (error) return { error: safeActionError(error, "Could not load saved tests.") };

    const tests: SavedCustomTest[] = [];
    for (const row of data ?? []) {
      const definition = customTestDefinitionSchema.safeParse(row.definition);
      if (!definition.success) continue;
      tests.push({
        id: row.id as string,
        name: row.name as string,
        definition: definition.data,
        draft: definition.data.draft,
        createdAt: row.created_at as string,
      });
    }
    return { tests };
  } catch (error) {
    return { error: safeActionError(error, "Could not load saved tests.") };
  }
}

export async function deleteCustomTestAction(input: {
  id: string;
}): Promise<{ ok: boolean } | { error: string }> {
  const id = String(input.id ?? "").trim();
  if (!id) return { error: "Invalid test." };
  try {
    const supabase = await createClient();
    const uid = await userId(supabase);
    if (!uid) return { error: "Unauthorized" };
    const { error } = await supabase.from("custom_tests").delete().eq("id", id).eq("user_id", uid);
    if (error) return { error: safeActionError(error, "Could not delete the test.") };
    revalidatePath("/practice/builder");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not delete the test. Try again.") };
  }
}
