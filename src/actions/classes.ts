"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";
import { generateJoinCode } from "@/lib/classroom/joinCode";
import {
  createClassSchema,
  type ClassRow,
  type CreateClassInput,
  type RosterRow,
} from "@/lib/classroom/types";

type ClassDbRow = {
  id: string;
  name: string;
  join_code: string;
  archived_at: string | null;
  created_at: string;
};

function mapClass(row: ClassDbRow, memberCount?: number): ClassRow {
  return {
    id: row.id,
    name: row.name,
    joinCode: row.join_code,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
    ...(memberCount !== undefined ? { memberCount } : {}),
  };
}

const CLASS_COLS = "id, name, join_code, archived_at, created_at";

/**
 * Create a class. Generating a class IS what grants the teacher capability, so
 * we flip the role via the sanctioned become_teacher() RPC (role is otherwise
 * not self-writable — migration 0030). The join code is generated app-side and
 * retried on the rare unique collision. RLS scopes the insert to teacher_id=self.
 */
export async function createClassAction(
  input: CreateClassInput,
): Promise<{ ok: true; classRow: ClassRow } | { error: string }> {
  const parsed = createClassSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid class name." };
  }

  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    // Grant the teacher capability first (idempotent, definer-gated). A teacher
    // with no class is recoverable; a class whose owner never got the role flip
    // would be hidden from its own teacher's nav.
    const { error: roleErr } = await supabase.rpc("become_teacher");
    if (roleErr) {
      return { error: safeActionError(roleErr, "Could not create the class. Try again.") };
    }

    let created: ClassDbRow | null = null;
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data, error } = await supabase
        .from("classes")
        .insert({ teacher_id: userId, name: parsed.data.name, join_code: generateJoinCode() })
        .select(CLASS_COLS)
        .single();
      if (!error && data) {
        created = data as ClassDbRow;
        break;
      }
      lastErr = error;
      // 23505 = unique_violation (join_code collision) → regenerate + retry.
      if ((error as { code?: string } | null)?.code !== "23505") break;
    }
    if (!created) {
      return { error: safeActionError(lastErr, "Could not create the class. Try again.") };
    }

    revalidatePath("/classes");
    return { ok: true, classRow: mapClass(created, 0) };
  } catch (error) {
    return { error: safeActionError(error, "Could not create the class. Try again.") };
  }
}

/** Classes the caller teaches (active only), newest first, with member counts. */
export async function listClassesAction(): Promise<
  { classes: ClassRow[] } | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { data, error } = await supabase
      .from("classes")
      .select(CLASS_COLS)
      .eq("teacher_id", userId)
      .is("archived_at", null)
      .order("created_at", { ascending: false });
    if (error) return { error: safeActionError(error, "Could not load your classes.") };

    const rows = (data ?? []) as ClassDbRow[];
    const ids = rows.map((r) => r.id);
    const counts = new Map<string, number>();
    if (ids.length) {
      const { data: members } = await supabase
        .from("class_members")
        .select("class_id")
        .in("class_id", ids);
      for (const m of (members ?? []) as { class_id: string }[]) {
        counts.set(m.class_id, (counts.get(m.class_id) ?? 0) + 1);
      }
    }
    return { classes: rows.map((r) => mapClass(r, counts.get(r.id) ?? 0)) };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your classes.") };
  }
}

/** A single class the caller teaches (RLS-scoped to the owner). */
export async function getClassAction(
  classId: string,
): Promise<{ classRow: ClassRow } | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    if (!claims?.claims.sub) return { error: "Unauthorized" };

    const { data, error } = await supabase
      .from("classes")
      .select(CLASS_COLS)
      .eq("id", classId)
      .maybeSingle();
    if (error) return { error: safeActionError(error, "Could not load the class.") };
    if (!data) return { error: "Class not found." };
    return { classRow: mapClass(data as ClassDbRow) };
  } catch (error) {
    return { error: safeActionError(error, "Could not load the class.") };
  }
}

/** Rotate a class's join code (the old code stops working). Owner-only via RLS. */
export async function rotateJoinCodeAction(
  classId: string,
): Promise<{ ok: true; joinCode: string } | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    if (!claims?.claims.sub) return { error: "Unauthorized" };

    let updated: { join_code: string } | null = null;
    let lastErr: unknown = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const { data, error } = await supabase
        .from("classes")
        .update({ join_code: generateJoinCode() })
        .eq("id", classId)
        .select("join_code")
        .maybeSingle();
      if (!error) {
        updated = data as { join_code: string } | null;
        break;
      }
      lastErr = error;
      if ((error as { code?: string } | null)?.code !== "23505") break;
    }
    if (!updated) {
      // maybeSingle returns null with no error when RLS hid the row (not owner).
      return { error: safeActionError(lastErr, "Could not rotate the code.") };
    }
    revalidatePath(`/classes/${classId}`);
    return { ok: true, joinCode: updated.join_code };
  } catch (error) {
    return { error: safeActionError(error, "Could not rotate the code.") };
  }
}

/**
 * The roster of a class the caller teaches: each member's non-PII card
 * (display_name / cefr_level / target_exam from the column-scoped
 * teacher_student_card view) plus their join date. RLS returns no membership
 * rows for a class the caller does not own, so a non-owner gets an empty roster.
 */
export async function getRosterAction(
  classId: string,
): Promise<{ roster: RosterRow[] } | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    if (!claims?.claims.sub) return { error: "Unauthorized" };

    const { data: members, error } = await supabase
      .from("class_members")
      .select("student_id, joined_at")
      .eq("class_id", classId)
      .order("joined_at", { ascending: true });
    if (error) return { error: safeActionError(error, "Could not load the roster.") };

    const rows = (members ?? []) as { student_id: string; joined_at: string }[];
    if (!rows.length) return { roster: [] };

    const ids = rows.map((r) => r.student_id);
    const { data: cards } = await supabase
      .from("teacher_student_card")
      .select("id, display_name, cefr_level, target_exam")
      .in("id", ids);
    const byId = new Map(
      ((cards ?? []) as {
        id: string;
        display_name: string | null;
        cefr_level: string | null;
        target_exam: string | null;
      }[]).map((c) => [c.id, c]),
    );

    const roster: RosterRow[] = rows.map((r) => {
      const card = byId.get(r.student_id);
      return {
        studentId: r.student_id,
        displayName: card?.display_name ?? null,
        cefrLevel: card?.cefr_level ?? null,
        targetExam: card?.target_exam ?? null,
        joinedAt: r.joined_at,
      };
    });
    return { roster };
  } catch (error) {
    return { error: safeActionError(error, "Could not load the roster.") };
  }
}
