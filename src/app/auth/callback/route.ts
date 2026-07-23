import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { friendlyAuthError } from "@/lib/errors";
import {
  LOCALE_COOKIE,
  NATIVE_LANGUAGE_COOKIE,
  interfaceLocaleForNativeLanguage,
  isSupportedLocale,
} from "@/i18n/config";
import { isKnownLanguageCode } from "@/lib/profile/languages";

type OtpType = "signup" | "email" | "recovery" | "invite" | "email_change";

function isOtpType(value: string | null): value is OtpType {
  return value === "signup" || value === "email" || value === "recovery" || value === "invite" || value === "email_change";
}

function safeRedirectPath(value: string | null) {
  if (!value) return "/dashboard";
  return value.startsWith("/") && !value.startsWith("//") && !value.includes("://")
    ? value
    : "/dashboard";
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const tokenHash = requestUrl.searchParams.get("token_hash");
  const type = requestUrl.searchParams.get("type");
  const next = safeRedirectPath(requestUrl.searchParams.get("next"));

  const supabase = await createClient();

  async function redirectAfterAuthentication(path: string) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    const nativeLanguage = isKnownLanguageCode(user?.user_metadata.native_language)
      ? user.user_metadata.native_language
      : null;
    const metadataUiLanguage = user?.user_metadata.ui_language;
    const uiLanguage = isSupportedLocale(metadataUiLanguage)
      ? metadataUiLanguage
      : nativeLanguage
        ? interfaceLocaleForNativeLanguage(nativeLanguage)
        : null;

    // The auth trigger creates the profile before this callback runs. Metadata
    // survives email confirmation, so this also works when the confirmation
    // link is opened on a different device from the original signup.
    if (user && (nativeLanguage || uiLanguage)) {
      await supabase
        .from("profiles")
        .update({
          ...(nativeLanguage ? { native_language: nativeLanguage } : {}),
          ...(uiLanguage ? { ui_language: uiLanguage } : {}),
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
    }

    const response = NextResponse.redirect(new URL(path, request.url));
    const cookieOptions = {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax" as const,
    };
    if (nativeLanguage) {
      response.cookies.set(NATIVE_LANGUAGE_COOKIE, nativeLanguage, cookieOptions);
    }
    if (uiLanguage) {
      response.cookies.set(LOCALE_COOKIE, uiLanguage, cookieOptions);
    }
    return response;
  }

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(friendlyAuthError(error.message))}`, request.url));
    }

    return redirectAfterAuthentication(type === "recovery" ? "/reset-password/update" : next);
  }

  if (tokenHash && isOtpType(type)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type,
    });

    if (error) {
      return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(friendlyAuthError(error.message))}`, request.url));
    }

    return redirectAfterAuthentication(type === "recovery" ? "/reset-password/update" : next);
  }

  return NextResponse.redirect(new URL("/login?message=Your email has been confirmed. Please log in.", request.url));
}
