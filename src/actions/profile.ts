"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { profileUpdateSchema, type ProfileUpdateInput } from "@/lib/profile/types";
import { LOCALE_COOKIE, isSupportedLocale } from "@/i18n/config";
import { safeActionError } from "@/lib/errors";
import { contentLanguageForExam, isLearnLang } from "@/lib/teaching/language";

/**
 * Save the current user's profile + preferences. Validates with Zod, then
 * upserts the profiles row (the signup trigger normally provides it; upsert is
 * a defensive fallback). RLS scopes the write to the authenticated user.
 */
export async function updateProfileAction(
  input: ProfileUpdateInput,
): Promise<{ ok: true } | { error: string }> {
  const parsed = profileUpdateSchema.safeParse(input);
  if (!parsed.success) {
    return { error: "Some settings were invalid. Check the form and try again." };
  }

  try {
    const supabase = await createClient();
    // Local JWT verify (no network round-trip); middleware already validated the
    // session and RLS scopes the write by user.
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    const email = claimsData?.claims.email;
    if (!userId) return { error: "Unauthorized" };

    const v = parsed.data;
    const row: Record<string, unknown> = {
      id: userId,
      updated_at: new Date().toISOString(),
    };
    // email is NOT NULL with no default — include it so the upsert insert path
    // (edge case where no row exists yet) does not fail.
    if (email) row.email = email;
    if (v.displayName !== undefined) row.display_name = v.displayName || null;
    if (v.nativeLanguage !== undefined) row.native_language = v.nativeLanguage || null;
    if (v.uiLanguage !== undefined) row.ui_language = v.uiLanguage;
    if (v.targetExam !== undefined) row.target_exam = v.targetExam;
    if (v.examDate !== undefined) row.exam_date = v.examDate;
    if (v.cefrLevel !== undefined) row.cefr_level = v.cefrLevel;
    if (v.preferences !== undefined || v.cefrLevel !== undefined) {
      // `tours` is SERVER-OWNED: it is written only by markTourDoneAction's
      // read-merge, never by a Settings save. A Settings form submits a
      // page-load-time snapshot of the whole preferences bag, so writing it
      // as-is here would revert any tour completed since the page loaded —
      // preserve whatever is currently in the DB instead of trusting the
      // incoming value.
      const { data: currentRow } = await supabase
        .from("profiles")
        .select("preferences, target_exam")
        .eq("id", userId)
        .maybeSingle();
      const currentPreferences = (currentRow?.preferences ?? {}) as Record<string, unknown>;
      const incomingPreferences = (v.preferences ?? currentPreferences) as Record<string, unknown>;
      const currentTours = currentPreferences.tours as Record<string, string> | undefined;
      const currentLearn =
        currentPreferences.learn && typeof currentPreferences.learn === "object"
          ? (currentPreferences.learn as Record<string, unknown>)
          : {};
      const incomingLearn =
        incomingPreferences.learn && typeof incomingPreferences.learn === "object"
          ? (incomingPreferences.learn as Record<string, unknown>)
          : {};
      const contentLanguage =
        typeof incomingLearn.contentLanguage === "string" && isLearnLang(incomingLearn.contentLanguage)
          ? incomingLearn.contentLanguage
          : typeof currentLearn.contentLanguage === "string" && isLearnLang(currentLearn.contentLanguage)
            ? currentLearn.contentLanguage
            : contentLanguageForExam(v.targetExam ?? currentRow?.target_exam ?? null);
      const currentLevels =
        currentLearn.levelByLanguage && typeof currentLearn.levelByLanguage === "object"
          ? (currentLearn.levelByLanguage as Record<string, unknown>)
          : {};
      const mergedLevels = { ...currentLevels };
      if (v.cefrLevel === null) delete mergedLevels[contentLanguage];
      else if (v.cefrLevel !== undefined) mergedLevels[contentLanguage] = v.cefrLevel;
      const mergedLearn = {
        ...incomingLearn,
        levelByLanguage: mergedLevels,
        ...(currentLearn.articleTuningByLanguage
          ? { articleTuningByLanguage: currentLearn.articleTuningByLanguage }
          : {}),
      };
      row.preferences = {
        ...incomingPreferences,
        learn: mergedLearn,
        ...(currentTours ? { tours: currentTours } : {}),
      };
    }

    const { error } = await supabase.from("profiles").upsert(row, { onConflict: "id" });
    if (error) {
      return { error: safeActionError(error, "Could not save your settings. Try again.") };
    }

    // Keep the active UI locale in sync when a supported interface language is
    // saved, so the chrome flips on the next render (the cookie is the SSR
    // source of truth). Unsupported codes are stored but don't change the cookie.
    if (v.uiLanguage !== undefined && isSupportedLocale(v.uiLanguage)) {
      (await cookies()).set(LOCALE_COOKIE, v.uiLanguage, {
        path: "/",
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "lax",
      });
      revalidatePath("/", "layout");
    }

    revalidatePath("/settings");
    return { ok: true };
  } catch (error) {
    return { error: safeActionError(error, "Could not save your settings. Try again.") };
  }
}
