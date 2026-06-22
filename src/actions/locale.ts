"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { LOCALE_COOKIE, isSupportedLocale } from "@/i18n/config";
import { safeActionError } from "@/lib/errors";

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

/**
 * Switch the active UI locale. Sets the cookie (the SSR source of truth) and
 * best-effort persists to profiles.ui_language for cross-device durability.
 * Revalidates the layout so the whole chrome re-renders in the new language.
 */
export async function setLocaleAction(
  locale: string,
): Promise<{ ok: true } | { error: string }> {
  if (!isSupportedLocale(locale)) return { error: "Unsupported language." };

  try {
    const cookieStore = await cookies();
    cookieStore.set(LOCALE_COOKIE, locale, {
      path: "/",
      maxAge: LOCALE_COOKIE_MAX_AGE,
      sameSite: "lax",
    });

    // Durable backstop so the choice follows the user to a new device/session.
    const supabase = await createClient();
    const { data } = await supabase.auth.getClaims();
    const userId = data?.claims.sub;
    const email = data?.claims.email;
    if (userId) {
      await supabase.from("profiles").upsert(
        {
          id: userId,
          ui_language: locale,
          ...(email ? { email } : {}),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "id" },
      );
    }

    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not change the language. Try again.") };
  }
}
