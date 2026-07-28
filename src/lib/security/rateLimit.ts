import "server-only";
import { createClient } from "@/lib/supabase/server";

export interface QuotaResult {
  allowed: boolean;
  reason: "minute_cap" | "day_cap" | "unauthorized" | "quota_check_failed" | null;
}

interface AiQuotaRow {
  allowed: boolean;
  minute_count: number;
  day_count: number;
  reason: "minute_cap" | "day_cap" | "unauthorized" | null;
}

const DEFAULT_DAILY_LIMIT = 50;
const DEFAULT_MINUTE_LIMIT = 8;

/**
 * Parses AI_DAILY_LIMIT / AI_MINUTE_LIMIT defensively: missing, blank,
 * non-numeric, non-integer, or non-positive values all fall back to the
 * default -- a malformed env value must neither lock every user out nor
 * silently disable the cap. Pure and exported (rather than inlined) so it
 * can be proven offline in active/probe-quota.mjs without touching the
 * network.
 */
export function parseLimit(raw: string | undefined, fallback: number): number {
  if (raw === undefined) return fallback;
  const trimmed = raw.trim();
  if (trimmed === "") return fallback;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n <= 0) return fallback;
  return n;
}

export function parseDailyLimit(raw: string | undefined): number {
  return parseLimit(raw, DEFAULT_DAILY_LIMIT);
}

const DAY_CAP = parseDailyLimit(process.env.AI_DAILY_LIMIT);
const MINUTE_CAP = parseLimit(process.env.AI_MINUTE_LIMIT, DEFAULT_MINUTE_LIMIT);

/**
 * Per-user minute + daily cap on AI-generation-triggering actions. Backed by
 * the consume_ai_quota(minute_cap, day_cap) RPC (supabase/migrations/0010_
 * api_usage.sql) -- a security-definer function that atomically upserts +
 * increments UTC minute and calendar-day counters on the api_usage table --
 * concurrent requests for the same user serialize on those rows' locks, so
 * there's no read-then-write race between simultaneous generations. The
 * minute cap is the burst-abuse guard (a script firing generations back to
 * back); the day cap is the cost guard. (0041_ai_quota.sql added a narrower
 * day-only single-arg overload that predates this wiring -- both coexist in
 * the DB by Postgres overload resolution, but only this 2-arg version is
 * called from the app now.)
 *
 * Fails CLOSED on auth/RPC/network errors. A quota outage may temporarily
 * pause generation, but it can never turn into an unmetered path to expensive
 * AI calls. It also fails closed when the RPC reports that a cap was reached.
 */
function onQuotaCheckFailure(context: string, detail: unknown): QuotaResult {
  console.error(`consumeAiQuota ${context}:`, detail);
  return { allowed: false, reason: "quota_check_failed" };
}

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

    const { data, error } = await supabase.rpc("consume_ai_quota", {
      p_minute_cap: MINUTE_CAP,
      p_day_cap: DAY_CAP,
    });
    if (error) {
      return onQuotaCheckFailure("RPC error", error);
    }

    const row: AiQuotaRow | undefined = Array.isArray(data) ? data[0] : data;
    if (!row) {
      return onQuotaCheckFailure("empty RPC response", null);
    }

    if (row.allowed) return { allowed: true, reason: null };
    return { allowed: false, reason: row.reason ?? "day_cap" };
  } catch (error) {
    return onQuotaCheckFailure("unexpected error", error);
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
