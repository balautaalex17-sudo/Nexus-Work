import "server-only";
import { createClient } from "@/lib/supabase/server";
import {
  computeDiagnostics,
  resolveTargetExam,
  toDiagRow,
  type DiagRow,
  type Diagnostics,
} from "@/lib/diagnostics/compute";

/** One completed paper in the per-student list (any exam-mode attempt). */
export interface StudentPaper {
  id: string;
  exam: string;
  part: string;
  score: number;
  maxScore: number;
  createdAt: string;
}

export interface StudentView {
  studentId: string;
  displayName: string | null;
  cefrLevel: string | null;
  diagnostics: Diagnostics;
  /** All the student's completed exam-mode papers, newest first. */
  papers: StudentPaper[];
}

/**
 * Load a student's read-only diagnostics for a teacher. Authorization is RLS:
 * teacher_student_card only returns a card for the caller's own students
 * (is_my_student), and the history SELECT policy returns the student's rows only
 * to their teacher. If the caller is not this student's teacher, the card is null
 * and we return null (the page shows a not-found/empty state). No service key,
 * no cross-user query the policies don't already allow.
 */
export async function getStudentView(studentId: string): Promise<StudentView | null> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims.sub) return null;

  const { data: card } = await supabase
    .from("teacher_student_card")
    .select("display_name, cefr_level, target_exam")
    .eq("id", studentId)
    .maybeSingle();
  if (!card) return null; // not my student → RLS hid the card

  const { data } = await supabase
    .from("history")
    .select("id, exam, part, score, max_score, created_at, mode")
    .eq("user_id", studentId)
    .order("created_at", { ascending: false })
    .limit(200);

  const rows: DiagRow[] = ((data ?? []) as DiagRow[]).map(toDiagRow);
  const targetExam = resolveTargetExam(rows, (card.target_exam as string | null) ?? null);
  const diagnostics = computeDiagnostics(rows, targetExam, (card.cefr_level as string | null) ?? null);

  // The student's completed papers (exam-mode attempts only — not teaching-mode
  // conversations), newest first (the query is already ordered).
  const papers: StudentPaper[] = ((data ?? []) as Array<Record<string, unknown>>)
    .filter((r) => r.mode === "exam")
    .map((r) => ({
      id: String(r.id),
      exam: String(r.exam),
      part: String(r.part),
      score: Number(r.score ?? 0),
      maxScore: Number(r.max_score ?? 0),
      createdAt: String(r.created_at),
    }));

  return {
    studentId,
    displayName: (card.display_name as string | null) ?? null,
    cefrLevel: (card.cefr_level as string | null) ?? null,
    diagnostics,
    papers,
  };
}
