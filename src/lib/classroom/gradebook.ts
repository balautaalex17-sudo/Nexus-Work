import "server-only";
import { createClient } from "@/lib/supabase/server";

export type GradebookStatus = "submitted" | "not_submitted" | "missed";

export interface GradebookCell {
  status: GradebookStatus;
  score?: number;
  maxScore?: number;
  historyId?: string;
}

export interface GradebookAssignment {
  id: string;
  exam: string | null;
  part: string | null;
  customTestId: string | null;
  deadline: string | null;
}

export interface GradebookStudent {
  studentId: string;
  displayName: string | null;
  cells: Record<string, GradebookCell>;
}

export interface Gradebook {
  className: string;
  assignments: GradebookAssignment[];
  students: GradebookStudent[];
}

/**
 * Build the students × assignments grade matrix for a class the caller TEACHES.
 * Teacher-only: we verify teacher_id === caller (a member could read the class
 * name, so RLS alone isn't enough to gate the aggregate — R5). The student set
 * is the UNION of current members AND anyone who submitted one of the
 * assignments, so a student who later left keeps their past grades (the read
 * keys off assignment ownership via is_my_assignment_submission — KTD5/KTD8).
 * Left students have no teacher_student_card (is_my_student is false), so their
 * name shows as null. Returns null if the caller does not own the class.
 */
export async function getGradebook(classId: string): Promise<Gradebook | null> {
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

  const { data: assignmentsRaw } = await supabase
    .from("assignments")
    .select("id, exam, part, custom_test_id, deadline")
    .eq("class_id", classId)
    .order("created_at", { ascending: true });
  const assignments: GradebookAssignment[] = ((assignmentsRaw ?? []) as {
    id: string;
    exam: string | null;
    part: string | null;
    custom_test_id: string | null;
    deadline: string | null;
  }[]).map((a) => ({
    id: a.id,
    exam: a.exam,
    part: a.part,
    customTestId: a.custom_test_id,
    deadline: a.deadline,
  }));
  const assignmentIds = assignments.map((a) => a.id);

  const [{ data: members }, submissionsRes] = await Promise.all([
    supabase.from("class_members").select("student_id").eq("class_id", classId),
    assignmentIds.length
      ? supabase
          .from("history")
          .select("id, user_id, assignment_id, score, max_score")
          .in("assignment_id", assignmentIds)
      : Promise.resolve({ data: [] as never[] }),
  ]);
  const memberIds = ((members ?? []) as { student_id: string }[]).map((m) => m.student_id);

  const submissions = (submissionsRes.data ?? []) as {
    id: string;
    user_id: string;
    assignment_id: string;
    score: number;
    max_score: number;
  }[];

  // Current members' display names (left students have no card → null).
  const nameById = new Map<string, string | null>();
  if (memberIds.length) {
    const { data: cards } = await supabase
      .from("teacher_student_card")
      .select("id, display_name")
      .in("id", memberIds);
    for (const c of (cards ?? []) as { id: string; display_name: string | null }[]) {
      nameById.set(c.id, c.display_name);
    }
  }

  const subByKey = new Map<string, (typeof submissions)[number]>();
  for (const s of submissions) subByKey.set(`${s.user_id}::${s.assignment_id}`, s);

  const studentIds = new Set<string>([...memberIds, ...submissions.map((s) => s.user_id)]);
  const now = Date.now();

  const students: GradebookStudent[] = [...studentIds]
    .map((sid) => {
      const cells: Record<string, GradebookCell> = {};
      for (const a of assignments) {
        const sub = subByKey.get(`${sid}::${a.id}`);
        if (sub) {
          cells[a.id] = {
            status: "submitted",
            score: sub.score,
            maxScore: sub.max_score,
            historyId: sub.id,
          };
        } else {
          const missed = Boolean(a.deadline) && now > new Date(a.deadline as string).getTime();
          cells[a.id] = { status: missed ? "missed" : "not_submitted" };
        }
      }
      return { studentId: sid, displayName: nameById.get(sid) ?? null, cells };
    })
    .sort((x, y) => (x.displayName ?? "~").localeCompare(y.displayName ?? "~"));

  return { className: cls.name as string, assignments, students };
}
