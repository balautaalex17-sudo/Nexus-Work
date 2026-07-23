"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  LOCALE_COOKIE,
  NATIVE_LANGUAGE_COOKIE,
  interfaceLocaleForNativeLanguage,
  isSupportedLocale,
} from "@/i18n/config";
import { safeActionError } from "@/lib/errors";
import { isKnownLanguageCode } from "@/lib/profile/languages";

const LOCALE_COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year
const PREFERENCE_COOKIE_OPTIONS = {
  path: "/",
  maxAge: LOCALE_COOKIE_MAX_AGE,
  sameSite: "lax" as const,
};

/**
 * Save the public first-visit choice. The native language is kept separately
 * from the UI locale so any learner can choose their real L1 while unsupported
 * interface catalogs fall back to English.
 */
export async function setWelcomeLanguageAction(
  nativeLanguage: string,
): Promise<{ ok: true } | { error: string }> {
  if (!isKnownLanguageCode(nativeLanguage)) {
    return { error: "Unsupported language." };
  }

  try {
    const uiLocale = interfaceLocaleForNativeLanguage(nativeLanguage);
    const cookieStore = await cookies();
    cookieStore.set(NATIVE_LANGUAGE_COOKIE, nativeLanguage, PREFERENCE_COOKIE_OPTIONS);
    cookieStore.set(LOCALE_COOKIE, uiLocale, PREFERENCE_COOKIE_OPTIONS);

    // Keep the public first step independent from Supabase latency. The signup
    // action copies these cookies into auth metadata, and the confirmation
    // callback persists that metadata to the profile.
    revalidatePath("/", "layout");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not save the language. Try again.") };
  }
}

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
    cookieStore.set(LOCALE_COOKIE, locale, PREFERENCE_COOKIE_OPTIONS);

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
