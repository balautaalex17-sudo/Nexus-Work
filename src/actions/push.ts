"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { safeActionError } from "@/lib/errors";

// Web Push subscribe / unsubscribe (Phase F / U11). RLS scopes rows to the
// authenticated user; the dispatch Cron reads them via the service role.

const subscribeSchema = z.object({
  subscription: z
    .object({
      endpoint: z.string().url().max(1000),
      keys: z.object({ p256dh: z.string().min(1), auth: z.string().min(1) }),
    })
    .passthrough(),
  timezone: z.string().max(64).optional(),
});

export async function subscribeAction(
  input: z.infer<typeof subscribeSchema>,
): Promise<{ ok: true } | { error: string }> {
  const parsed = subscribeSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid subscription." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        user_id: userId,
        endpoint: parsed.data.subscription.endpoint,
        subscription: parsed.data.subscription,
        timezone: parsed.data.timezone ?? null,
      },
      { onConflict: "endpoint" },
    );
    if (error) return { error: error.message };
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not enable reminders.") };
  }
}

export async function unsubscribeAction(endpoint: string): Promise<{ ok: true } | { error: string }> {
  if (!z.string().url().max(1000).safeParse(endpoint).success) return { error: "Invalid endpoint." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const { error } = await supabase
      .from("push_subscriptions")
      .delete()
      .eq("endpoint", endpoint)
      .eq("user_id", userId);
    if (error) return { error: error.message };
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not turn off reminders.") };
  }
}
