"use server";

import { createClient } from "@/lib/supabase/server";
import { type Exam } from "@/lib/exercises/types";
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
 * Read-only diagnostics over the user's `history`. getClaims() for the id (RLS
 * scopes the rows), then the shared computeDiagnostics aggregation. No AI, one
 * query plus a small profile read.
 */
export async function getDiagnostics(): Promise<Diagnostics> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;

  const fallbackExam: Exam = "FCE";
  if (!userId) return emptyDiagnostics(fallbackExam, null);

  const [{ data: profile }, { data }] = await Promise.all([
    supabase.from("profiles").select("target_exam, cefr_level").eq("id", userId).maybeSingle(),
    supabase
      .from("history")
      .select("exam, part, score, max_score, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(200),
  ]);

  const cefrLevel = (profile?.cefr_level as string | null) ?? null;
  const rows: DiagRow[] = ((data ?? []) as DiagRow[]).map(toDiagRow);
  const targetExam = resolveTargetExam(rows, (profile?.target_exam as string | null) ?? null);
  return computeDiagnostics(rows, targetExam, cefrLevel);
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
export async function getPacing(): Promise<PacingRow[]> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) return [];

  const { data } = await supabase
    .from("history")
    .select("part, exam, elapsed_sec, created_at")
    .eq("user_id", userId)
    .not("elapsed_sec", "is", null)
    .order("created_at", { ascending: false })
    .limit(60);

  return (data ?? [])
    .filter((r) => typeof r.elapsed_sec === "number")
    .map((r) => ({
      part: r.part as string,
      exam: r.exam as Exam,
      elapsedSec: r.elapsed_sec as number,
      createdAt: r.created_at as string,
    }));
}
