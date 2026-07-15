"use server";

import { createClient } from "@/lib/supabase/server";
import { type Exam } from "@/lib/exercises/types";
import { placementResultSchema } from "@/lib/placement/scoring";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  computeDiagnostics,
  emptyDiagnostics,
  resolveTargetExam,
  toDiagRow,
  type DiagRow,
  type Diagnostics,
} from "@/lib/diagnostics/compute";

// Diagnostics types now live in @/lib/diagnostics/compute (the source-agnostic
// aggregation reused by the teacher classroom views). Re-export them so existing
// importers of "@/actions/diagnostics" keep working.
export type {
  Diagnostics,
  SkillResult,
  SubSkillStat,
  WeekPoint,
  DiagRow,
} from "@/lib/diagnostics/compute";

/**
 * Read-only diagnostics over the user's `history`, SCOPED to a single exam so the
 * dashboard reflects the chosen target (per-exam stats, empty when that exam has
 * no attempts). getClaims() for the id (RLS scopes the rows), then the shared
 * computeDiagnostics aggregation. No AI, one query plus a small profile read.
 *
 * `examOverride` (the Dashboard's selected exam) is used as the target AND the
 * DB filter — so switching exams reads only that exam's rows. Without it (study
 * plan / daily triage callers), the target resolves from the profile / most
 * attempted and rows are scoped to it in memory.
 */
export async function getDiagnostics(examOverride?: Exam): Promise<Diagnostics> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  const fallbackExam: Exam = "FCE";
  if (!userId) return emptyDiagnostics(examOverride ?? fallbackExam, null);

  let historyQuery = supabase
    .from("history")
    .select("exam, part, score, max_score, created_at")
    .eq("user_id", userId)
    .eq("mode", "exam") // exam analytics never include teaching-mode attempts
    .order("created_at", { ascending: false })
    .limit(200);
  // With an explicit exam, filter at the DB (lighter query, and never diluted by
  // the 200-row cap across other exams). Without it, pull all to resolve target.
  if (examOverride) historyQuery = historyQuery.eq("exam", examOverride);

  const [{ data: profile }, { data }] = await Promise.all([
    supabase.from("profiles").select("target_exam").eq("id", userId).maybeSingle(),
    historyQuery,
  ]);

  const rows: DiagRow[] = ((data ?? []) as DiagRow[]).map(toDiagRow);
  const targetExam = examOverride ?? resolveTargetExam(rows, (profile?.target_exam as string | null) ?? null);
  const { data: placement } = await createAdminClient()
    .from("placement_sessions")
    .select("result")
    .eq("user_id", userId)
    .eq("exam", targetExam)
    .eq("status", "completed")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle<{ result: unknown }>();
  const placementResult = placementResultSchema.safeParse(placement?.result);
  // The legacy profile field has no exam provenance, so using it here could show
  // an English level on a Spanish, French, or German dashboard.
  const cefrLevel = placementResult.success ? placementResult.data.level : null;
  // examOverride rows are already DB-filtered; otherwise scope to the resolved target.
  const scopedRows = examOverride ? rows : rows.filter((r) => r.exam === targetExam);
  return computeDiagnostics(scopedRows, targetExam, cefrLevel);
}

/**
 * The exam the Dashboard is currently viewing: an explicit `?exam=` selection,
 * else the saved profile target, else the most-attempted exam, else FCE. When
 * the param is present (the common switch path) this returns immediately with no
 * query, so switching exams stays fast.
 */
export async function resolveViewedExam(examParam?: Exam | null): Promise<Exam> {
  if (examParam) return examParam;
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) return "FCE";
  const [{ data: profile }, { data }] = await Promise.all([
    supabase.from("profiles").select("target_exam").eq("id", userId).maybeSingle(),
    supabase
      .from("history")
      .select("exam, part, score, max_score, created_at")
      .eq("user_id", userId)
      .eq("mode", "exam")
      .order("created_at", { ascending: false })
      .limit(200),
  ]);
  const rows: DiagRow[] = ((data ?? []) as DiagRow[]).map(toDiagRow);
  return resolveTargetExam(rows, (profile?.target_exam as string | null) ?? null);
}

export interface PacingRow {
  part: string;
  exam: Exam;
  elapsedSec: number;
  createdAt: string;
}

/**
 * Recent attempts that captured a per-part elapsed time (pacing trainer). Only
 * auto-marked reading/UoE parts record elapsed_sec; writing/speaking and
 * pre-migration rows are null and excluded.
 */
export async function getPacing(examOverride?: Exam): Promise<PacingRow[]> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) return [];

  let query = supabase
    .from("history")
    .select("part, exam, elapsed_sec, created_at")
    .eq("user_id", userId)
    .eq("mode", "exam")
    .not("elapsed_sec", "is", null)
    .order("created_at", { ascending: false })
    .limit(60);
  if (examOverride) query = query.eq("exam", examOverride);
  const { data } = await query;

  return (data ?? [])
    .filter((r) => typeof r.elapsed_sec === "number")
    .map((r) => ({
      part: r.part as string,
      exam: r.exam as Exam,
      elapsedSec: r.elapsed_sec as number,
      createdAt: r.created_at as string,
    }));
}
