import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface QuotaResult {
  allowed: boolean;
  reason: "minute_cap" | "day_cap" | "unauthorized" | "quota_check_failed" | null;
}

interface AiQuotaRow {
  allowed: boolean;
  day_count: number;
}

const DEFAULT_DAILY_LIMIT = 50;

/**
 * Parses AI_DAILY_LIMIT defensively: missing, blank, non-numeric,
 * non-integer, or non-positive values all fall back to DEFAULT_DAILY_LIMIT --
 * a malformed env value must neither lock every user out nor silently
 * disable the cap. Pure and exported (rather than inlined) so it can be
 * proven offline in active/probe-quota.mjs without touching the network.
 */
export function parseDailyLimit(raw: string | undefined): number {
  if (raw === undefined) return DEFAULT_DAILY_LIMIT;
  const trimmed = raw.trim();
  if (trimmed === "") return DEFAULT_DAILY_LIMIT;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) return DEFAULT_DAILY_LIMIT;
  return n;
}

const DAY_CAP = parseDailyLimit(process.env.AI_DAILY_LIMIT);

/**
 * Per-user daily cap on AI-generation-triggering actions. Backed by the
 * consume_ai_quota(integer) RPC (supabase/migrations/0041_ai_quota.sql), a
 * security-definer function that atomically upserts + increments a UTC
 * calendar-day counter on the existing api_usage table -- concurrent
 * requests for the same user+day serialize on that row's lock, so there's
 * no read-then-write race between two simultaneous generations.
 *
 * Fails OPEN (allowed: true) on any unexpected auth/RPC/network error --
 * an outage in the quota check must never block all generation. Fails
 * CLOSED only when the RPC cleanly reports the day's count is over the cap.
 */
export async function consumeAiQuota(): Promise<QuotaResult> {
  try {
    const supabase = await createClient();
    // getClaims() verifies the JWT locally (no network round-trip), matching
    // the convention used at every generateExerciseAction-style call site.
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) {
      return { allowed: false, reason: "unauthorized" };
    }

    const { data, error } = await supabase.rpc("consume_ai_quota", { p_limit: DAY_CAP });
    if (error) {
      console.error("consumeAiQuota RPC error:", error);
      return { allowed: true, reason: null };
    }

    const row: AiQuotaRow | undefined = Array.isArray(data) ? data[0] : data;
    if (!row) {
      console.error("consumeAiQuota: empty RPC response");
      return { allowed: true, reason: null };
    }

    if (row.allowed) return { allowed: true, reason: null };
    // day_count 0 only occurs on the RPC's auth.uid()-null branch (the normal
    // insert path always returns >= 1) — report it as the auth failure it is.
    return { allowed: false, reason: row.day_count === 0 ? "unauthorized" : "day_cap" };
  } catch (error) {
    console.error("consumeAiQuota unexpected error:", error);
    return { allowed: true, reason: null };
  }
}

export function quotaErrorMessage(result: QuotaResult): string {
  switch (result.reason) {
    case "day_cap":
      return `You've reached today's practice-generation limit (${DAY_CAP}/day). It resets at midnight UTC -- come back then for more.`;
    case "unauthorized":
      return "Please sign in to generate practice.";
    case "minute_cap":
      return "You're generating too quickly. Wait a moment and try again.";
    default:
      return "Could not verify usage quota. Try again.";
  }
}
