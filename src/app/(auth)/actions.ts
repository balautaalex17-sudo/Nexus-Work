"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authQuotaErrorMessage, consumeAuthQuota } from "@/lib/security/authRateLimit";
import {
  resolveAuthRedirectOrigin,
  safeAuthRedirectPath,
} from "@/lib/security/authRedirect";
import { friendlyLoginError, safeActionError } from "@/lib/errors";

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
  redirect(safeAuthRedirectPath(next));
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
  const origin = resolveAuthRedirectOrigin({
    nodeEnv: process.env.NODE_ENV,
    vercelEnv: process.env.VERCEL_ENV,
    vercelUrl: process.env.VERCEL_URL,
    requestOrigin: headerStore.get("origin"),
  });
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
  const origin = resolveAuthRedirectOrigin({
    nodeEnv: process.env.NODE_ENV,
    vercelEnv: process.env.VERCEL_ENV,
    vercelUrl: process.env.VERCEL_URL,
    requestOrigin: headerStore.get("origin"),
  });
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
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
