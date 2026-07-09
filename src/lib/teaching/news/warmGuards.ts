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

/** Spend `cost` units of today's global warm budget; false = over budget. */
export async function consumeWarmBudget(cost: number): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_warm_budget", {
      p_limit: warmDailyLimit(),
      p_cost: cost,
    });
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}
