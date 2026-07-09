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
  const native = data?.native_language;
  if (typeof native === "string" && native.trim()) return native.trim();
  const ui = data?.ui_language;
  if (typeof ui === "string" && ui.trim() && ui.trim() !== "en") return ui.trim();

  const resolved = await resolveLocale();
  if (resolved && resolved !== "en") return resolved;
  return null;
}
