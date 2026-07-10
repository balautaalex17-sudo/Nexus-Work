"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";
import { logAuditEvent } from "@/lib/security/auditLog";
import { generateJoinCode } from "@/lib/classroom/joinCode";
import {
  createClassSchema,
  joinClassSchema,
  type ClassRow,
  type CreateClassInput,
  type JoinClassInput,
  type JoinStatus,
  type MemberClassRow,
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

    // Audit the privileged role flip. become_teacher() returns void (no
    // elevated-vs-already-teacher signal without an extra read), so this logs
    // on every successful call; the RPC itself is idempotent. Never throws.
    await logAuditEvent({
      actorId: userId,
      action: "role.become_teacher",
      targetType: "user",
      targetId: userId,
    });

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

/**
 * Join a class by code. Routes through the join_class_by_code security-definer
 * helper (the student needs no prior read access to classes; the helper is
 * parameterized, rate-limited, idempotent, and returns a generic not-found so
 * there is no existence oracle). Returns a status code the client localizes.
 */
export async function joinClassAction(
  input: JoinClassInput,
): Promise<{ status: JoinStatus }> {
  const parsed = joinClassSchema.safeParse(input);
  if (!parsed.success) return { status: "not_found" };

  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    if (!claims?.claims.sub) return { status: "error" };

    const { data, error } = await supabase.rpc("join_class_by_code", {
      p_code: parsed.data.code,
    });
    if (error) return { status: "error" };

    // The RPC returns a single-row table → an array of { status, joined_class_id }.
    const row = Array.isArray(data) ? data[0] : data;
    const status = (row as { status?: string } | null)?.status;
    if (status === "joined") {
      revalidatePath("/classes");
      return { status: "joined" };
    }
    if (status === "rate_limited") return { status: "rate_limited" };
    return { status: "not_found" };
  } catch {
    return { status: "error" };
  }
}

/** Leave a class (delete own membership). Revokes the teacher's live read; past
 * gradebook entries persist (they key off assignment ownership, not membership). */
export async function leaveClassAction(
  classId: string,
): Promise<{ ok: true } | { error: string }> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { error } = await supabase
      .from("class_members")
      .delete()
      .eq("class_id", classId)
      .eq("student_id", userId);
    if (error) return { error: safeActionError(error, "Could not leave the class.") };

    revalidatePath("/classes");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not leave the class.") };
  }
}

/** Active classes the caller is a member of (student view), newest join first. */
export async function myClassesAction(): Promise<
  { classes: MemberClassRow[] } | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claims } = await supabase.auth.getClaims();
    const userId = claims?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { data: memberships, error } = await supabase
      .from("class_members")
      .select("class_id, joined_at")
      .eq("student_id", userId)
      .order("joined_at", { ascending: false });
    if (error) return { error: safeActionError(error, "Could not load your classes.") };

    const rows = (memberships ?? []) as { class_id: string; joined_at: string }[];
    if (!rows.length) return { classes: [] };

    const ids = rows.map((r) => r.class_id);
    const { data: classes } = await supabase
      .from("classes")
      .select("id, name")
      .in("id", ids)
      .is("archived_at", null);
    const byId = new Map(
      ((classes ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]),
    );

    const result: MemberClassRow[] = rows
      .filter((r) => byId.has(r.class_id)) // drop archived classes
      .map((r) => ({ id: r.class_id, name: byId.get(r.class_id) ?? "", joinedAt: r.joined_at }));
    return { classes: result };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your classes.") };
  }
}
