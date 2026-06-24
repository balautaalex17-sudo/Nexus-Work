"use server";

import { getTranslations, getLocale } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getDiagnostics, type Diagnostics } from "@/actions/diagnostics";
import { getMistakeLog, type MistakeRow } from "@/actions/history";
import { exerciseSchema, type Exam } from "@/lib/exercises/types";
import { describeExerciseItem } from "@/lib/exercises/itemDetails";
import { normalizeMistakeLog, updateMistakePatternLog } from "@/lib/exercises/mistakeLog";
import {
  classifyMistakePatterns,
  summarizeWeek,
  type ClassifyItem,
} from "@/lib/exercises/aiClassify";
import { rankStudyActions, type StudyAction, type StudyFocusInput } from "@/lib/study/nextUp";
import { selectReviewQueue, countDueForReview } from "@/lib/study/reviewQueue";
import { buildStudyPlan, type StudyPlan } from "@/lib/study/planner";

// Weakest attempted part across all skills, with its exam — used to send the
// learner to a fresh paper targeting their weakest area.
function weakestPart(diag: Diagnostics): StudyFocusInput["weakest"] {
  let best: StudyFocusInput["weakest"] = null;
  for (const skill of diag.skills) {
    for (const sub of skill.subSkills) {
      if (sub.attempts <= 0) continue;
      if (!best || sub.accuracyPct < best.accuracyPct) {
        best = {
          exam: diag.targetExam,
          part: sub.part,
          partName: sub.partName,
          accuracyPct: sub.accuracyPct,
        };
      }
    }
  }
  return best;
}

export interface StudyFocusResult {
  actions: StudyAction[];
  top: StudyAction;
  dueReviewCount: number;
  // Hero readiness summary for the Dashboard ring. This is REWARD, not analytics
  // — the per-skill breakdown tables stay on Diagnostics, so the launchpad split
  // holds; the home screen just gets one number worth feeling good about.
  readiness: number;
  band: string;
  cefrLevel: string | null;
  hasData: boolean;
}

/** The single next-action authority (Dashboard card, triage, focus all use it). */
export async function getStudyFocus(): Promise<StudyFocusResult> {
  const [diag, mistakes] = await Promise.all([getDiagnostics(), getMistakeLog()]);
  const dueReviewCount = countDueForReview(mistakes);
  const input: StudyFocusInput = {
    totalAttempts: diag.totalAttempts,
    dueReviewCount,
    hasCefrLevel: Boolean(diag.cefrLevel),
    weakest: weakestPart(diag),
  };
  const t = await getTranslations("dashboard");
  const actions = rankStudyActions(input, t);
  return {
    actions,
    top: actions[0],
    dueReviewCount,
    readiness: diag.overallReadiness,
    band: diag.overallBand,
    cefrLevel: diag.cefrLevel,
    hasData: diag.hasData,
  };
}

/** Mistakes due for review today, oldest-first, capped (the draining queue). */
export async function getReviewQueue(): Promise<MistakeRow[]> {
  const mistakes = await getMistakeLog();
  return selectReviewQueue(mistakes);
}

async function readExamDate(): Promise<string | null> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) return null;
  const { data } = await supabase
    .from("profiles")
    .select("exam_date")
    .eq("id", userId)
    .maybeSingle();
  return (data?.exam_date as string | null) ?? null;
}

/** Backward-scheduled study plan to the exam date, weighted by weak skills. */
export async function getStudyPlan(): Promise<{ plan: StudyPlan; diag: Diagnostics }> {
  const [diag, examDate, t, locale] = await Promise.all([
    getDiagnostics(),
    readExamDate(),
    getTranslations("dashboard"),
    getLocale(),
  ]);
  const weakAreas = diag.skills
    .filter((s) => s.hasData)
    .map((s) => ({ label: s.label, accuracyPct: s.accuracyPct }));
  const plan = buildStudyPlan({ examDate, weakAreas }, t, locale);
  return { plan, diag };
}

export interface TriageItem {
  kind: "review" | "weak-area" | "paper";
  title: string;
  detail: string;
  href: string;
  cta: string;
  done: boolean;
}

export interface DailyTriage {
  hasData: boolean;
  readiness: number;
  readinessBand: string;
  cefrLevel: string | null;
  daysUntilExam: number | null;
  items: TriageItem[];
}

async function countAttemptsToday(): Promise<number> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) return 0;
  const startOfTodayIso = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z").toISOString();
  const { data } = await supabase
    .from("history")
    .select("id")
    .eq("user_id", userId)
    .gte("created_at", startOfTodayIso);
  return (data ?? []).length;
}

/** Composes today's review + weakest-area drill + a paper, with readiness. */
export async function getDailyTriage(): Promise<DailyTriage> {
  const [diag, mistakes, examDate, attemptsToday, t] = await Promise.all([
    getDiagnostics(),
    getMistakeLog(),
    readExamDate(),
    countAttemptsToday(),
    getTranslations("dashboard"),
  ]);

  const dueReviewCount = countDueForReview(mistakes);
  const weak = weakestPart(diag);
  const plan = buildStudyPlan(
    {
      examDate,
      weakAreas: diag.skills.filter((s) => s.hasData).map((s) => ({ label: s.label, accuracyPct: s.accuracyPct })),
    },
    t,
  );

  const items: TriageItem[] = [];

  items.push({
    kind: "review",
    title: t("triage.review.title"),
    detail:
      dueReviewCount > 0
        ? t("triage.review.detailDue", { count: dueReviewCount })
        : t("triage.review.detailClear"),
    href: "/dashboard/review",
    cta: dueReviewCount > 0 ? t("triage.review.ctaStart") : t("triage.review.ctaBrowse"),
    done: dueReviewCount === 0,
  });

  if (weak) {
    items.push({
      kind: "weak-area",
      title: t("triage.weakArea.title", { partName: weak.partName }),
      detail: t("triage.weakArea.detail", { pct: weak.accuracyPct }),
      href: `/practice/${weak.exam}/${weak.part}`,
      cta: t("triage.weakArea.cta"),
      done: false,
    });
  }

  items.push({
    kind: "paper",
    title: t("triage.paper.title"),
    detail: attemptsToday > 0 ? t("triage.paper.detailDone", { count: attemptsToday }) : t("triage.paper.detailKeep"),
    href: "/practice",
    cta: t("triage.paper.cta"),
    done: attemptsToday > 0,
  });

  return {
    hasData: diag.hasData,
    readiness: diag.overallReadiness,
    readinessBand: diag.overallBand,
    cefrLevel: diag.cefrLevel,
    daysUntilExam: plan.daysUntil,
    items,
  };
}

// ---- Mistake-pattern classifier (U3/U4/U5) ----

export interface PatternGroup {
  category: string;
  label: string;
  count: number;
  examples: string[];
  sampleExam: Exam;
  samplePart: string;
}

export interface MistakePatternsResult {
  groups: PatternGroup[];
  summary: string;
  analyzedCount: number;
}

interface RawHistoryRow {
  id: string;
  exam: Exam;
  part: string;
  exercise: unknown;
  mistake_log: unknown;
  dismissed_mistakes: unknown;
}

const CLASSIFY_ROW_LIMIT = 50;
const CLASSIFY_ITEM_CAP = 30;

/**
 * Classify untagged unresolved mistakes into named patterns, persist the tags on
 * each attempt's mistake_log (composite attemptId::itemKey key, one row update
 * per attempt), and return the grouped patterns + a weekly summary. Best-effort:
 * AI failure leaves existing tags intact and still returns whatever is grouped.
 */
export async function analyzeMistakePatternsAction(): Promise<MistakePatternsResult> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) return { groups: [], summary: "", analyzedCount: 0 };

  const { data } = await supabase
    .from("history")
    .select("id, exam, part, exercise, mistake_log, dismissed_mistakes")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(CLASSIFY_ROW_LIMIT);

  const rows = (data ?? []) as RawHistoryRow[];

  interface Tagged {
    category: string;
    label: string;
    example: string;
    exam: Exam;
    part: string;
  }
  const tagged: Tagged[] = [];
  const classifyItems: ClassifyItem[] = [];
  // composite key -> where to write it back
  const refByKey = new Map<string, { rowId: string; itemKey: string; exam: Exam; part: string; correctAnswer: string }>();

  for (const row of rows) {
    const exercise = (() => {
      try {
        return exerciseSchema.parse(row.exercise);
      } catch {
        return null;
      }
    })();
    if (!exercise) continue;

    const dismissed = new Set(
      Array.isArray(row.dismissed_mistakes)
        ? (row.dismissed_mistakes as unknown[]).filter((v): v is string => typeof v === "string")
        : [],
    );
    const entries = normalizeMistakeLog(row.mistake_log);

    for (const entry of entries) {
      if (entry.resolvedAt || dismissed.has(entry.itemKey)) continue;
      if (entry.pattern) {
        tagged.push({
          category: entry.pattern.category,
          label: entry.pattern.label,
          example: entry.correctAnswer,
          exam: row.exam,
          part: row.part,
        });
        continue;
      }
      if (classifyItems.length >= CLASSIFY_ITEM_CAP) continue;
      const details = describeExerciseItem(exercise, entry.itemKey);
      if (!details) continue;
      const key = `${row.id}::${entry.itemKey}`;
      classifyItems.push({
        key,
        prompt: details.prompt,
        correctAnswer: entry.correctAnswer,
        userAnswer: entry.lastAnswer,
        part: row.part,
      });
      refByKey.set(key, {
        rowId: row.id,
        itemKey: entry.itemKey,
        exam: row.exam,
        part: row.part,
        correctAnswer: entry.correctAnswer,
      });
    }
  }

  // Classify the untagged batch and persist, grouped per attempt row.
  if (classifyItems.length > 0) {
    const tagMap = await classifyMistakePatterns(classifyItems);
    const perRow = new Map<string, { itemKey: string; pattern: { category: string; label: string } }[]>();
    for (const [key, pattern] of Object.entries(tagMap)) {
      const ref = refByKey.get(key);
      if (!ref) continue;
      const list = perRow.get(ref.rowId) ?? [];
      list.push({ itemKey: ref.itemKey, pattern });
      perRow.set(ref.rowId, list);
      tagged.push({
        category: pattern.category,
        label: pattern.label,
        example: ref.correctAnswer,
        exam: ref.exam,
        part: ref.part,
      });
    }

    for (const [rowId, patches] of perRow.entries()) {
      const sourceRow = rows.find((r) => r.id === rowId);
      if (!sourceRow) continue;
      let log: unknown = sourceRow.mistake_log;
      for (const patch of patches) {
        log = updateMistakePatternLog({ currentLog: log, itemKey: patch.itemKey, pattern: patch.pattern });
      }
      await supabase.from("history").update({ mistake_log: log }).eq("id", rowId);
    }
  }

  // Group all tagged mistakes by category.
  const byCategory = new Map<string, PatternGroup>();
  for (const t of tagged) {
    if (t.category === "other") continue;
    const group =
      byCategory.get(t.category) ??
      ({ category: t.category, label: t.label, count: 0, examples: [], sampleExam: t.exam, samplePart: t.part } satisfies PatternGroup);
    group.count += 1;
    if (t.example && group.examples.length < 3 && !group.examples.includes(t.example)) {
      group.examples.push(t.example);
    }
    byCategory.set(t.category, group);
  }
  const groups = Array.from(byCategory.values()).sort((a, b) => b.count - a.count);

  const summary = await summarizeWeek(
    groups.slice(0, 4).map((g) => ({ label: g.label, count: g.count, example: g.examples[0] ?? "" })),
  );

  return { groups, summary, analyzedCount: classifyItems.length };
}
