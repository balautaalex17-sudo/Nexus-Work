import "server-only";
import { createClient } from "@/lib/supabase/server";
import { logAuditEvent } from "@/lib/security/auditLog";
import { exerciseSchema, type Exercise } from "@/lib/exercises/types";
import { scoreExercise } from "@/lib/exercises/validators";

export interface TeacherSubmissionView {
  attemptId: string;
  exercise: Exercise;
  userAnswers: Record<string, string>;
  perItem: Record<string, boolean>;
  explanations: Record<string, string>;
  exam: string;
  part: string;
  score: number;
  maxScore: number;
  createdAt: string;
  studentName: string | null;
}

/**
 * A teacher's READ-ONLY view of ONE student submission to an assignment in a
 * class they teach — the exact paper the student did, with their answers.
 *
 * Authorization is layered (mirrors getGradebook — R5): (1) the caller must own
 * `classId` (a member can read the class name, so RLS alone isn't the gate);
 * (2) the submission's assignment must belong to that class (URL consistency).
 * The history row itself is readable under the "Teachers read assignment
 * submissions" RLS policy (is_my_assignment_submission), NOT the owner-scoped
 * getAttemptById path. Returns null on any authz miss → the route 404s.
 */
export async function getSubmissionForTeacher(
  classId: string,
  historyId: string,
): Promise<TeacherSubmissionView | null> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) return null;

  // (1) Teacher-only: the caller must own this class.
  const { data: cls } = await supabase
    .from("classes")
    .select("teacher_id")
    .eq("id", classId)
    .maybeSingle();
  if (!cls || cls.teacher_id !== userId) return null;

  // Read the submission (RLS lets a teacher read submissions to their assignments).
  const { data: row } = await supabase
    .from("history")
    .select(
      "id, user_id, exam, part, exercise, user_answers, per_item, ai_accepted, explanations, score, max_score, created_at, assignment_id",
    )
    .eq("id", historyId)
    .maybeSingle();
  if (!row || !row.assignment_id) return null;

  // (2) The submission's assignment must belong to THIS class.
  const { data: assignment } = await supabase
    .from("assignments")
    .select("class_id")
    .eq("id", row.assignment_id)
    .maybeSingle();
  if (!assignment || assignment.class_id !== classId) return null;

  // Authorization complete (class ownership + assignment-in-class) — record
  // the cross-tenant read in the tamper-evident audit trail (never throws).
  await logAuditEvent({
    actorId: userId,
    action: "teacher.view_submission",
    targetType: "user",
    targetId: row.user_id as string,
    metadata: { classId, assignmentId: row.assignment_id, paperId: historyId },
  });

  const exercise = exerciseSchema.parse(row.exercise);
  const userAnswers = (row.user_answers ?? {}) as Record<string, string>;
  const aiAccepted = (row.ai_accepted ?? {}) as Record<string, boolean>;
  const storedPerItem = row.per_item as Record<string, boolean> | null;
  const perItem = storedPerItem ?? scoreExercise(exercise, userAnswers, aiAccepted).perItem;
  const explanations = (row.explanations ?? {}) as Record<string, string>;

  // Student display name — only if they're a current member (teacher_student_card
  // filters on is_my_student). A student who left shows as null.
  const { data: card } = await supabase
    .from("teacher_student_card")
    .select("display_name")
    .eq("id", row.user_id)
    .maybeSingle();

  return {
    attemptId: row.id as string,
    exercise,
    userAnswers,
    perItem,
    explanations,
    exam: row.exam as string,
    part: row.part as string,
    score: row.score as number,
    maxScore: row.max_score as number,
    createdAt: row.created_at as string,
    studentName: (card?.display_name as string | null) ?? null,
  };
}
