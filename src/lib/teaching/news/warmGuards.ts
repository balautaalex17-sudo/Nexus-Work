import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

// Shared guards for every background warm path (feed refresh, article warm,
// cron). Lives apart from warm.ts so feed.ts can import guards without a
// feed.ts <-> warm.ts import cycle. All three are fail-CLOSED for spend:
// an RPC error means "don't warm" (the lazy on-demand path still works).

/** Kill switch: DISABLE_LEARN_WARM=1 stops all background warming. */
export function warmDisabled(): boolean {
  return process.env.DISABLE_LEARN_WARM === "1";
}

/** Daily global AI-call budget for background warming (trim+range guard —
 *  a blank env must not become 0 and silently disable warming). */
export function warmDailyLimit(): number {
  const raw = process.env.LEARN_WARM_DAILY_LIMIT?.trim();
  if (!raw) return 300;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.floor(n) : 300;
}

// Bucket name for the PUBLIC (unauthenticated) landing-demo warm spend. Its
// budget is isolated from 'global' (migration 0047) so an abusive anonymous
// visitor can starve only the demo, never real users' feed warming.
export const LANDING_DEMO_BUCKET = "landing_demo";

// Smaller daily AI-call budget for the landing demo bucket (same trim+range guard).
export function demoWarmDailyLimit(): number {
  const raw = process.env.LANDING_DEMO_DAILY_LIMIT?.trim();
  if (!raw) return 100;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.floor(n) : 100;
}

/** Atomic acquire-or-takeover-expired; false = someone else holds it live. */
export async function acquireWarmLock(key: string, ttlSeconds = 180): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("acquire_warm_lock", {
      p_key: key,
      p_ttl_seconds: ttlSeconds,
    });
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}

/** Spend `cost` units of today's warm budget for `bucket`; false = over budget.
 *  Defaults to the 'global' bucket + global limit (background warmers); the
 *  landing demo passes LANDING_DEMO_BUCKET + demoWarmDailyLimit() so its spend
 *  is isolated (migration 0047). */
export async function consumeWarmBudget(
  cost: number,
  bucket: string = "global",
  limit: number = warmDailyLimit(),
): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_warm_budget", {
      p_limit: limit,
      p_cost: cost,
      p_bucket: bucket,
    });
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}
