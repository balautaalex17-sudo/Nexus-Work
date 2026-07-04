import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface TeacherPaperRow {
  row: Record<string, unknown>;
  studentName: string | null;
}

/**
 * A teacher's READ-ONLY access to ONE of a student's completed papers (any type
 * — reading/UoE/listening, writing, or speaking), for the per-student view.
 *
 * Authorization (layered, like getGradebook/getSubmissionForTeacher — R5):
 * (1) the caller owns `classId`; (2) `studentId` is a current member of that
 * class; (3) the paper's `user_id` is that student. The history row itself is
 * readable under the "Teachers read student history" RLS policy (is_my_student),
 * so this exposes nothing the policy doesn't already permit. Returns null on any
 * miss → the route 404s. The caller parses `row` per part type.
 */
export async function getStudentPaperRowForTeacher(
  classId: string,
  studentId: string,
  historyId: string,
): Promise<TeacherPaperRow | null> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;

  // (1) caller owns the class.
  const { data: cls } = await supabase
    .from("classes")
    .select("teacher_id")
    .eq("id", classId)
    .maybeSingle();
  if (!cls || cls.teacher_id !== userId) return null;

  // (2) studentId is a member of this class.
  const { data: membership } = await supabase
    .from("class_members")
    .select("student_id")
    .eq("class_id", classId)
    .eq("student_id", studentId)
    .maybeSingle();
  if (!membership) return null;

  // (3) the paper (RLS: is_my_student lets the teacher read it) and it's theirs.
  const { data: row } = await supabase
    .from("history")
    .select("*")
    .eq("id", historyId)
    .maybeSingle();
  if (!row || row.user_id !== studentId) return null;

  const { data: card } = await supabase
    .from("teacher_student_card")
    .select("display_name")
    .eq("id", studentId)
    .maybeSingle();

  return {
    row: row as Record<string, unknown>,
    studentName: (card?.display_name as string | null) ?? null,
  };
}
