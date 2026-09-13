"use server";

import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { getDiagnostics, resolveViewedExam, type Diagnostics } from "@/actions/diagnostics";
import { getMistakeLog, type MistakeRow } from "@/actions/history";
import { examSchema, exerciseSchema, type Exam } from "@/lib/exercises/types";
import { describeExerciseItem } from "@/lib/exercises/itemDetails";
import { normalizeMistakeLog, updateMistakePatternLog } from "@/lib/exercises/mistakeLog";
import {
  classifyMistakePatterns,
  summarizeWeek,
  type ClassifyItem,
} from "@/lib/exercises/aiClassify";
import { rankStudyActions, type StudyAction, type StudyFocusInput } from "@/lib/study/nextUp";
import { selectReviewQueue, countDueForReview, selectLooseEnd } from "@/lib/study/reviewQueue";
import {
  deriveWeekActivity,
  pacingVerdict,
  type WeekActivity,
  type PacingVerdict,
} from "@/lib/study/homeSignals";
import { estimateSessionMinutes } from "@/lib/study/sessionLength";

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

/** A slim, serializable view of the "one loose end" mistake for the home card. */
export interface LooseEndView {
  partName: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  patternLabel: string | null;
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
  // Home-screen signals (the warm-paper launchpad). All honest, all derived from
  // data already in hand or one extra 28-day history read — see the plan
  // 2026-06-25-001-feat-dashboard-home-aesthetic.
  weakest: StudyFocusInput["weakest"];
  weakestMinutes: number | null;
  hasExamDate: boolean;
  examName: string | null;
  daysUntilExam: number | null;
  pacing: PacingVerdict;
  weekActivity: WeekActivity;
  attemptsToday: number;
  looseEnd: LooseEndView | null;
}

async function readRecentHistory(
  examOverride?: Exam,
): Promise<{ created_at: string; score: number; max_score: number }[]> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) return [];
  const since = new Date(Date.now() - 28 * 86_400_000).toISOString();
  let query = supabase
    .from("history")
    .select("created_at, score, max_score")
    .eq("user_id", userId)
    .gte("created_at", since)
    .order("created_at", { ascending: false });
  if (examOverride) query = query.eq("exam", examOverride);
  const { data } = await query;
  return (data ?? []).map((r) => ({
    created_at: r.created_at as string,
    score: Number(r.score ?? 0),
    max_score: Number(r.max_score ?? 0),
  }));
}

function computeDaysUntil(examDate: string | null, now: Date): number | null {
  if (!examDate) return null;
  const exam = new Date(`${examDate}T00:00:00Z`).getTime();
  const startToday = new Date(now.toISOString().slice(0, 10) + "T00:00:00Z").getTime();
  return Math.round((exam - startToday) / 86_400_000);
}

function windowAccuracy(rows: { score: number; max_score: number }[]): number | null {
  const max = rows.reduce((s, r) => s + r.max_score, 0);
  if (max <= 0) return null;
  const got = rows.reduce((s, r) => s + r.score, 0);
  return (got / max) * 100;
}

/** Exam code → display ("DELE_B1" → "DELE B1"; "FCE" → "FCE"). */
function formatExamName(exam: string): string {
  return exam.replace(/_/g, " ");
}

/**
 * The single next-action authority (Dashboard card, triage, focus all use it).
 * `examOverride` scopes the diagnostics, mistakes, and recent-activity signals to
 * the Dashboard's selected exam so the next step / loose end / week strip reflect
 * that exam only.
 */
export async function getStudyFocus(examOverride?: Exam): Promise<StudyFocusResult> {
  const [diag, mistakes, examDate, recent] = await Promise.all([
    getDiagnostics(examOverride),
    getMistakeLog(200, examOverride),
    readExamDate(),
    readRecentHistory(examOverride),
  ]);
  const dueReviewCount = countDueForReview(mistakes);
  const weakest = weakestPart(diag);
  const input: StudyFocusInput = {
    targetExam: diag.targetExam,
    totalAttempts: diag.totalAttempts,
    dueReviewCount,
    hasCefrLevel: Boolean(diag.cefrLevel),
    weakest,
  };
  const t = await getTranslations("dashboard");
  const actions = rankStudyActions(input, t);

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const weekActivity = deriveWeekActivity(
    recent.map((r) => r.created_at),
    now,
  );
  const attemptsToday = recent.filter((r) => r.created_at.slice(0, 10) === todayKey).length;
  const daysUntilExam = computeDaysUntil(examDate, now);
  const ms14 = now.getTime() - 14 * 86_400_000;
  const ms28 = now.getTime() - 28 * 86_400_000;
  const recentRows = recent.filter((r) => new Date(r.created_at).getTime() >= ms14);
  const priorRows = recent.filter((r) => {
    const ts = new Date(r.created_at).getTime();
    return ts < ms14 && ts >= ms28;
  });
  const pacing = pacingVerdict({
    hasExamDate: Boolean(examDate),
    daysUntilExam,
    attemptsLast14: recentRows.length,
    recentAccuracy: windowAccuracy(recentRows),
    priorAccuracy: windowAccuracy(priorRows),
  });
  const looseEndRow = selectLooseEnd(mistakes, now);
  const looseEnd: LooseEndView | null = looseEndRow
    ? {
        partName: looseEndRow.partName,
        prompt: looseEndRow.prompt,
        userAnswer: looseEndRow.userAnswer,
        correctAnswer: looseEndRow.correctAnswer,
        patternLabel: looseEndRow.pattern?.label ?? null,
      }
    : null;

  return {
    actions,
    top: actions[0],
    dueReviewCount,
    readiness: diag.overallReadiness,
    band: diag.overallBand,
    cefrLevel: diag.cefrLevel,
    hasData: diag.hasData,
    weakest,
    weakestMinutes: weakest ? estimateSessionMinutes(weakest.part) : null,
    hasExamDate: Boolean(examDate),
    examName: examDate ? formatExamName(diag.targetExam) : null,
    daysUntilExam,
    pacing,
    weekActivity,
    attemptsToday,
    looseEnd,
  };
}

/** Review one exam only, applying the scope before the daily queue cap. */
export async function getReviewQueue(examOverride?: Exam): Promise<MistakeRow[]> {
  const parsed = examSchema.safeParse(examOverride);
  const exam = await resolveViewedExam(parsed.success ? parsed.data : undefined);
  const mistakes = await getMistakeLog(200, exam);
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
