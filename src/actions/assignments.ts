"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";
import { examSchema, partSchema, type Exam, type PartId } from "@/lib/exercises/types";
import { isAssignablePart } from "@/lib/classroom/assignableParts";
import {
  createAssignmentSchema,
  type AssignmentRow,
  type CreateAssignmentInput,
  type StudentAssignmentRow,
} from "@/lib/classroom/types";

type AssignmentDbRow = {
  id: string;
  exam: string | null;
  part: string | null;
  custom_test_id: string | null;
  deadline: string | null;
  created_at: string;
};

/**
 * Create a homework assignment for a class. Owner-only via RLS (the assignments
 * insert with_check requires owns_class(class_id)). Only auto-gradable parts are
 * accepted (writing/speaking go through their own grade paths).
 */
export async function createAssignmentAction(
  input: CreateAssignmentInput,
): Promise<{ ok: true } | { error: string }> {
  const parsed = createAssignmentSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid assignment." };
  const exam = examSchema.safeParse(parsed.data.exam);
  const part = partSchema.safeParse(parsed.data.part);
  if (!exam.success || !part.success) return { error: "Invalid exam or part." };
  if (!isAssignablePart(exam.data as Exam, part.data as PartId)) {
    return { error: "That part can't be assigned as homework." };
  }
  // Validate the optional deadline is a real, future-or-any timestamp.
  let deadline: string | null = null;
  if (parsed.data.deadline) {
    const ts = new Date(parsed.data.deadline);
    if (Number.isNaN(ts.getTime())) return { error: "Invalid deadline." };
    deadline = ts.toISOString();
  }

  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    if (!claims?.claims.sub) return { error: "Unauthorized" };

    const { error } = await supabase.from("assignments").insert({
      class_id: parsed.data.classId,
      exam: exam.data,
      part: part.data,
      deadline,
    });
    if (error) return { error: safeActionError(error, "Could not create the assignment.") };

    revalidatePath(`/classes/${parsed.data.classId}`);
    revalidatePath("/classes");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not create the assignment.") };
  }
}

/**
 * Assign one of the teacher's own custom tests to a class. Owner-only on both
 * sides: the assignments insert requires owns_class (RLS), and we verify the
 * caller owns the custom test before linking it.
 */
export async function assignCustomTestAction(input: {
  classId: string;
  customTestId: string;
  deadline?: string;
}): Promise<{ ok: true } | { error: string }> {
  const classId = String(input.classId ?? "").trim();
  const customTestId = String(input.customTestId ?? "").trim();
  if (!classId || !customTestId) return { error: "Invalid assignment." };

  let deadline: string | null = null;
  if (input.deadline) {
    const ts = new Date(input.deadline);
    if (Number.isNaN(ts.getTime())) return { error: "Invalid deadline." };
    deadline = ts.toISOString();
  }

  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    // Verify the caller owns the test (RLS owner-only read confirms it).
    const { data: test } = await supabase
      .from("custom_tests")
      .select("id")
      .eq("id", customTestId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!test) return { error: "Test not found." };

    const { error } = await supabase
      .from("assignments")
      .insert({ class_id: classId, custom_test_id: customTestId, deadline });
    if (error) return { error: safeActionError(error, "Could not assign the test.") };

    revalidatePath(`/classes/${classId}`);
    revalidatePath("/classes");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not assign the test.") };
  }
}

/** Assignments for a class the caller teaches, with submission counts. */
export async function listClassAssignmentsAction(
  classId: string,
): Promise<{ assignments: AssignmentRow[] } | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    if (!claims?.claims.sub) return { error: "Unauthorized" };

    const { data, error } = await supabase
      .from("assignments")
      .select("id, exam, part, custom_test_id, deadline, created_at")
      .eq("class_id", classId)
      .order("created_at", { ascending: false });
    if (error) return { error: safeActionError(error, "Could not load assignments.") };

    const rows = (data ?? []) as AssignmentDbRow[];
    const ids = rows.map((r) => r.id);
    const counts = new Map<string, number>();
    if (ids.length) {
      // Teacher can read submissions to their own assignments (is_my_assignment_submission).
      const { data: subs } = await supabase
        .from("history")
        .select("assignment_id")
        .in("assignment_id", ids);
      for (const s of (subs ?? []) as { assignment_id: string }[]) {
        counts.set(s.assignment_id, (counts.get(s.assignment_id) ?? 0) + 1);
      }
    }

    return {
      assignments: rows.map((r) => ({
        id: r.id,
        exam: r.exam,
        part: r.part,
        customTestId: r.custom_test_id,
        deadline: r.deadline,
        createdAt: r.created_at,
        submittedCount: counts.get(r.id) ?? 0,
      })),
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not load assignments.") };
  }
}

/** A student's assigned work across all their classes, with per-item status. */
export async function myAssignmentsAction(): Promise<
  { assignments: StudentAssignmentRow[] } | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    // Classes I'm in → their assignments (members read class assignments via RLS).
    const { data: memberships } = await supabase
      .from("class_members")
      .select("class_id")
      .eq("student_id", userId);
    const classIds = ((memberships ?? []) as { class_id: string }[]).map((m) => m.class_id);
    if (!classIds.length) return { assignments: [] };

    const [{ data: assignments }, { data: classes }, { data: subs }] = await Promise.all([
      supabase
        .from("assignments")
        .select("id, class_id, exam, part, custom_test_id, deadline, created_at")
        .in("class_id", classIds)
        .order("created_at", { ascending: false }),
      supabase.from("classes").select("id, name").in("id", classIds),
      supabase.from("history").select("id, assignment_id").eq("user_id", userId).not("assignment_id", "is", null),
    ]);

    const classNames = new Map(
      ((classes ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]),
    );
    const submittedBy = new Map(
      ((subs ?? []) as { id: string; assignment_id: string }[]).map((s) => [s.assignment_id, s.id]),
    );

    const now = Date.now();
    const rows = ((assignments ?? []) as (AssignmentDbRow & { class_id: string })[]).map((a) => {
      const historyId = submittedBy.get(a.id) ?? null;
      const locked = !historyId && Boolean(a.deadline) && now > new Date(a.deadline as string).getTime();
      const status: StudentAssignmentRow["status"] = historyId
        ? "submitted"
        : locked
          ? "locked"
          : "todo";
      return {
        id: a.id,
        classId: a.class_id,
        className: classNames.get(a.class_id) ?? "",
        exam: a.exam,
        part: a.part,
        customTestId: a.custom_test_id,
        deadline: a.deadline,
        status,
        historyId,
      };
    });

    return { assignments: rows };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your assignments.") };
  }
}
