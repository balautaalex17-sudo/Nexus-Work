"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";
import type { SessionStatus } from "@/lib/teaching";

// Teaching session lifecycle (U1 of the functional plan). A "session" is the thin
// container for a daily loop (start → read/talk → complete). RLS scopes every
// read/write to the authenticated user; the engine never reads these rows.

export interface TeachingSession {
  id: string;
  status: SessionStatus;
  topic: string | null;
  articleId: string | null;
}

const startSchema = z.object({
  topic: z.string().max(120).optional(),
  articleId: z.string().max(200).optional(),
});

interface SessionRow {
  id: string;
  status: SessionStatus;
  topic: string | null;
  article_id: string | null;
}

const toSession = (r: SessionRow): TeachingSession => ({
  id: r.id,
  status: r.status,
  topic: r.topic,
  articleId: r.article_id,
});

/**
 * Resume the learner's most recent open session, or start a new one. Never a
 * blank page — the loop entry always returns a session.
 */
export async function startOrResumeSessionAction(
  input: z.infer<typeof startSchema> = {},
): Promise<{ session: TeachingSession } | { error: string }> {
  const parsed = startSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid session request." };

  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { data: existing } = await supabase
      .from("teaching_sessions")
      .select("id, status, topic, article_id")
      .eq("user_id", userId)
      .eq("status", "active")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle<SessionRow>();

    if (existing) return { session: toSession(existing) };

    const { data: created, error } = await supabase
      .from("teaching_sessions")
      .insert({
        user_id: userId,
        topic: parsed.data.topic ?? null,
        article_id: parsed.data.articleId ?? null,
      })
      .select("id, status, topic, article_id")
      .single<SessionRow>();

    if (error || !created) {
      return { error: safeActionError(error, "Could not start a session.") };
    }
    return { session: toSession(created) };
  } catch (error) {
    return { error: safeActionError(error, "Could not start a session.") };
  }
}

/**
 * Mark the learner's active session complete. Idempotent (only flips an `active`
 * row; a re-call is a no-op). The reward/streak update is a separate concern
 * (recordSessionAction).
 */
export async function completeSessionAction(
  sessionId: string,
): Promise<{ ok: true } | { error: string }> {
  if (!z.string().uuid().safeParse(sessionId).success) {
    return { error: "Invalid session id." };
  }
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { error } = await supabase
      .from("teaching_sessions")
      .update({ status: "completed", completed_at: new Date().toISOString() })
      .eq("id", sessionId)
      .eq("user_id", userId)
      .eq("status", "active");

    if (error) return { error: safeActionError(error, "Could not complete the session.") };
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not complete the session.") };
  }
}
