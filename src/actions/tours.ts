"use server";

import { createClient } from "@/lib/supabase/server";
import { preferencesSchema } from "@/lib/profile/types";
import { TOUR_KEYS } from "@/components/tours/tourTypes";

// Returns the caller's completed-tour map ({ tourKey: isoDate }).
export async function getMyToursAction(): Promise<Record<string, string>> {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return {};
  const { data } = await supabase
    .from("profiles")
    .select("preferences")
    .eq("id", userId)
    .maybeSingle();
  const parsed = preferencesSchema.safeParse(data?.preferences ?? {});
  return parsed.success ? (parsed.data.tours ?? {}) : {};
}

// Read-merge write: never overwrites the rest of the preferences bag.
export async function markTourDoneAction(tourKey: string): Promise<void> {
  if (typeof tourKey !== "string" || tourKey.length > 40) return;
  if (!(TOUR_KEYS as readonly string[]).includes(tourKey)) return;
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims.sub;
  if (!userId) return;
  const { data } = await supabase
    .from("profiles")
    .select("preferences")
    .eq("id", userId)
    .maybeSingle();
  const parsed = preferencesSchema.safeParse(data?.preferences ?? {});
  const prefs = parsed.success ? parsed.data : {};
  const tours = { ...(prefs.tours ?? {}), [tourKey]: new Date().toISOString() };
  await supabase
    .from("profiles")
    .update({ preferences: { ...prefs, tours } })
    .eq("id", userId);
}
