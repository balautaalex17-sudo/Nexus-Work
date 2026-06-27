import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  computeDiagnostics,
  resolveTargetExam,
  toDiagRow,
  type DiagRow,
  type Diagnostics,
} from "@/lib/diagnostics/compute";

export interface ClassDiagnostics {
  className: string;
  memberCount: number;
  diagnostics: Diagnostics;
}

/**
 * Aggregate diagnostics over the UNION of a class's members' history — the
 * class's weakest skills. Reuses the source-agnostic computeDiagnostics (KTD4)
 * over every row owned by a member (RLS: the teacher reads member history via
 * is_my_student). Teacher-only: we verify teacher_id === caller (a member can
 * read the class name, so RLS alone wouldn't gate the aggregate — R5). Returns
 * null if the caller does not own the class.
 */
export async function getClassDiagnostics(classId: string): Promise<ClassDiagnostics | null> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;

  const { data: cls } = await supabase
    .from("classes")
    .select("teacher_id, name")
    .eq("id", classId)
    .maybeSingle();
  if (!cls || cls.teacher_id !== userId) return null; // teacher-only

  const { data: members } = await supabase
    .from("class_members")
    .select("student_id")
    .eq("class_id", classId);
  const memberIds = ((members ?? []) as { student_id: string }[]).map((m) => m.student_id);

  if (!memberIds.length) {
    const empty = computeDiagnostics([], resolveTargetExam([], null), null);
    return { className: cls.name as string, memberCount: 0, diagnostics: empty };
  }

  const { data } = await supabase
    .from("history")
    .select("exam, part, score, max_score, created_at")
    .in("user_id", memberIds)
    .eq("mode", "exam") // class analytics never include teaching-mode attempts
    .order("created_at", { ascending: false })
    .limit(2000);

  const rows: DiagRow[] = ((data ?? []) as DiagRow[]).map(toDiagRow);
  const targetExam = resolveTargetExam(rows, null);
  const diagnostics = computeDiagnostics(rows, targetExam, null);

  return { className: cls.name as string, memberCount: memberIds.length, diagnostics };
}
