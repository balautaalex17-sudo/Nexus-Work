"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { logAuditEvent } from "@/lib/security/auditLog";
import { safeActionError } from "@/lib/errors";
import type { AuthState } from "@/app/(auth)/actions";

/**
 * Change the signed-in user's password. Re-authenticates with the current
 * password first (Supabase doesn't require it for updateUser, but verifying it
 * prevents a hijacked session from silently changing the password), then sets
 * the new one. Keeps the session active.
 */
export async function changePasswordAction(_: AuthState, formData: FormData): Promise<AuthState> {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (password.length < 8) {
    return { error: "Use at least 8 characters for your new password." };
  }
  if (password !== confirmPassword) {
    return { error: "The two new passwords do not match." };
  }
  if (password === currentPassword) {
    return { error: "Choose a password different from your current one." };
  }

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const email = claimsData?.claims.email;
  if (!email) return { error: "Your session has expired. Log in again." };

  const { error: reauthError } = await supabase.auth.signInWithPassword({
    email,
    password: currentPassword,
  });
  if (reauthError) {
    return { error: "Your current password is incorrect." };
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: safeActionError(error, "Could not update your password. Try again.") };
  }

  return { message: "Password updated." };
}

/** Sign the user out of every device/session, then return to login. */
export async function signOutEverywhereAction() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/login");
}

/**
 * Gather everything we store about the user (profile + every attempt) for a
 * GDPR data export. RLS scopes both reads to the authenticated user.
 */
export async function exportDataAction(): Promise<
  { data: { exportedAt: string; profile: unknown; history: unknown[] } } | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const [{ data: profile }, { data: history }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("history").select("*").eq("user_id", userId).order("created_at", { ascending: true }),
    ]);

    return {
      data: {
        exportedAt: new Date().toISOString(),
        profile: profile ?? null,
        history: history ?? [],
      },
    };
  } catch (error) {
    return { error: safeActionError(error, "Could not export your data. Try again.") };
  }
}

/**
 * Permanently delete the signed-in user's account and all their data. Gated by a
 * typed email confirmation that must match the account email. Uses the admin
 * client to remove the auth user; FK `on delete cascade` clears history,
 * api_usage, custom_drill_sets and the profile row.
 */
export async function deleteAccountAction(_: AuthState, formData: FormData): Promise<AuthState> {
  const confirmEmail = String(formData.get("confirmEmail") ?? "").trim();

  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  const email = claimsData?.claims.email;
  if (!userId || !email) return { error: "Your session has expired. Log in again." };

  if (confirmEmail.toLowerCase() !== String(email).toLowerCase()) {
    return { error: "The email you typed does not match your account email." };
  }

  // Audit BEFORE the destructive call, while the actor/email still exist. The
  // audit_log row has no FK, so it survives the user row being cascaded away.
  // logAuditEvent never throws, so it cannot block the deletion.
  await logAuditEvent({
    actorId: userId,
    action: "account.delete",
    targetType: "user",
    targetId: userId,
    metadata: { email },
  });

  try {
    const admin = createAdminClient();
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      return { error: safeActionError(error, "Could not delete your account. Try again.") };
    }
  } catch (error) {
    return { error: safeActionError(error, "Account deletion is unavailable right now. Try again later.") };
  }

  await supabase.auth.signOut();
  redirect("/login");
}
