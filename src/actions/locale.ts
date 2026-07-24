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
 * Save the signed-in learner's onboarding choice. Native language and UI locale
 * stay separate so unsupported interface catalogs can fall back to English
 * without losing the learner's real L1.
 */
export async function setWelcomeLanguageAction(
  nativeLanguage: string,
): Promise<{ ok: true } | { error: string }> {
  if (!isKnownLanguageCode(nativeLanguage)) {
    return { error: "Unsupported language." };
  }

  try {
    const uiLocale = interfaceLocaleForNativeLanguage(nativeLanguage);
    const supabase = await createClient();
    const { data, error: authError } = await supabase.auth.getClaims();
    const userId = data?.claims.sub;
    const email = data?.claims.email;
    if (authError || !userId) {
      return { error: "Unauthorized" };
    }

    const { error: profileError } = await supabase.from("profiles").upsert(
      {
        id: userId,
        ...(email ? { email } : {}),
        native_language: nativeLanguage,
        ui_language: uiLocale,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "id" },
    );
    if (profileError) {
      return {
        error: safeActionError(profileError, "Could not save the language. Try again."),
      };
    }

    const cookieStore = await cookies();
    cookieStore.set(NATIVE_LANGUAGE_COOKIE, nativeLanguage, PREFERENCE_COOKIE_OPTIONS);
    cookieStore.set(LOCALE_COOKIE, uiLocale, PREFERENCE_COOKIE_OPTIONS);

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
