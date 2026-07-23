"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authQuotaErrorMessage, consumeAuthQuota } from "@/lib/security/authRateLimit";
import { friendlyLoginError, safeActionError } from "@/lib/errors";
import {
  LOCALE_COOKIE,
  NATIVE_LANGUAGE_COOKIE,
  interfaceLocaleForNativeLanguage,
  isSupportedLocale,
} from "@/i18n/config";
import { isKnownLanguageCode } from "@/lib/profile/languages";

export interface AuthState {
  error?: string;
  message?: string;
}

export async function loginAction(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/dashboard");

  const quota = await consumeAuthQuota();
  if (!quota.allowed) {
    return { error: authQuotaErrorMessage(quota) };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    return { error: friendlyLoginError(error) };
  }

  // Only same-origin absolute paths. Reject protocol-relative ("//host") and
  // the backslash variant ("/\host" — browsers normalise "\" to "/" in the
  // Location path, yielding scheme-relative "//host"), plus any explicit scheme.
  const isSafeRedirect =
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\") &&
    !next.includes("\\") &&
    !next.includes("://");
  redirect(isSafeRedirect ? next : "/dashboard");
}

export async function requestPasswordResetAction(
  _: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();

  if (!email) {
    return { error: "Enter the email address for your account." };
  }

  const quota = await consumeAuthQuota();
  if (!quota.allowed) {
    return { error: authQuotaErrorMessage(quota) };
  }

  const supabase = await createClient();
  const headerStore = await headers();
  const origin = headerStore.get("origin") ?? "https://examcraft-ai.vercel.app";
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password/update`,
  });

  if (error) {
    return { error: safeActionError(error, "Could not send a reset email. Try again.") };
  }

  return {
    message:
      "If an account exists for that email, we sent a password reset link. Open it, then choose a new password.",
  };
}

export async function updatePasswordAction(_: AuthState, formData: FormData): Promise<AuthState> {
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 8) {
    return { error: "Use at least 8 characters for your new password." };
  }

  if (password !== confirmPassword) {
    return { error: "The two passwords do not match." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    return { error: safeActionError(error, "Could not update your password. Request a fresh reset link and try again.") };
  }

  await supabase.auth.signOut();
  return { message: "Password updated. You can now log in with your new password." };
}

export async function signupAction(_: AuthState, formData: FormData): Promise<AuthState> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password !== confirmPassword) {
    return { error: "The two passwords do not match." };
  }

  const quota = await consumeAuthQuota();
  if (!quota.allowed) {
    return { error: authQuotaErrorMessage(quota) };
  }

  const supabase = await createClient();
  const headerStore = await headers();
  const cookieStore = await cookies();
  const origin = headerStore.get("origin") ?? "https://examcraft-ai.vercel.app";
  const nativeLanguageValue = cookieStore.get(NATIVE_LANGUAGE_COOKIE)?.value;
  const uiLanguageValue = cookieStore.get(LOCALE_COOKIE)?.value;
  const nativeLanguage = isKnownLanguageCode(nativeLanguageValue) ? nativeLanguageValue : null;
  const uiLanguage = nativeLanguage
    ? interfaceLocaleForNativeLanguage(nativeLanguage)
    : isSupportedLocale(uiLanguageValue)
      ? uiLanguageValue
      : null;
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data:
        nativeLanguage || uiLanguage
          ? {
              ...(nativeLanguage ? { native_language: nativeLanguage } : {}),
              ...(uiLanguage ? { ui_language: uiLanguage } : {}),
            }
          : undefined,
    },
  });
  if (error) {
    return { error: safeActionError(error, "Could not create the account. Try again.") };
  }

  return {
    message: "Check your email for the confirmation link, then come back and log in.",
  };
}

export async function logoutAction() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
