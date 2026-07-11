import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export interface AuditEvent {
  actorId: string | null;
  action: string; // dotted, e.g. "account.delete", "role.become_teacher", "teacher.view_student_paper"
  targetType?: string; // e.g. "user", "history", "class"
  targetId?: string | null;
  metadata?: Record<string, unknown>;
}

/**
 * Append one row to the tamper-evident audit_log (migration 0048: RLS with no
 * policies, so only the service_role admin client can write; an append-only
 * trigger blocks UPDATE/DELETE even for service_role). FIRE-AND-FORGET: never
 * throws — a logging failure must never break the privileged action it records.
 */
export async function logAuditEvent(event: AuditEvent): Promise<void> {
  try {
    const admin = createAdminClient();
    const { error } = await admin.from("audit_log").insert({
      actor_id: event.actorId,
      action: event.action,
      target_type: event.targetType ?? null,
      target_id: event.targetId ?? null,
      metadata: event.metadata ?? {},
    });
    if (error) {
      console.error("logAuditEvent insert failed:", error.message);
    }
  } catch (error) {
    console.error("logAuditEvent failed:", error);
  }
}
