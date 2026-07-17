import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveLocale } from "@/i18n/locale";

/**
 * The language to gloss/translate words INTO. Most learners never separately
 * visit Settings to pick a distinct "native language" — they only set the
 * interface language, and expect tap-to-translate to land there. So: an
 * explicit native_language wins if set, otherwise fall back to ui_language
 * (when it's not the English default), otherwise the actually-rendered locale
 * (profiles.ui_language is only written by an explicit save/switch — a locale
 * resolved from the cookie/Accept-Language fallback never persists there),
 * else null (English glosses).
 * (Moved verbatim from actions/teaching.ts so background warm jobs share it.)
 */
export async function resolveNativeLang(
  supabase: SupabaseClient,
  userId: string,
): Promise<string | null> {
  const { data } = await supabase
    .from("profiles")
    .select("native_language, ui_language")
    .eq("id", userId)
    .maybeSingle<{ native_language: string | null; ui_language: string | null }>();
  return resolveNativeLangFromProfile(data?.native_language, data?.ui_language);
}

/** Resolve the native language when the caller already loaded the profile. */
export async function resolveNativeLangFromProfile(
  native: string | null | undefined,
  ui: string | null | undefined,
): Promise<string | null> {
  const fromProfile = nativeLangFromProfile(native, ui);
  if (fromProfile) return fromProfile;

  const resolved = await resolveLocale();
  if (resolved && resolved !== "en") return resolved;
  return null;
}

/**
 * The request-free first two resolution tiers (explicit native_language, then a
 * non-English ui_language). Shared with contexts that have no request locale
 * (the daily warm cron) so the tier logic can't drift.
 */
export function nativeLangFromProfile(
  native: string | null | undefined,
  ui: string | null | undefined,
): string | null {
  if (typeof native === "string" && native.trim()) return native.trim();
  if (typeof ui === "string" && ui.trim() && ui.trim() !== "en") return ui.trim();
  return null;
}
