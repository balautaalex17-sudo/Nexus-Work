import "server-only";
import { cookies, headers } from "next/headers";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  isSupportedLocale,
  type Locale,
} from "./config";

/**
 * Resolve the active UI locale for the current request, server-side.
 *
 * Order (KTD2): cookie -> Accept-Language (best supported match) -> default.
 * The cookie is the steady-state source of truth (set on save / switch / login
 * seed), so this adds no DB read on a normal navigation. Profile-backed
 * persistence is handled by the write paths (setLocaleAction, updateProfileAction,
 * login seed), which set the cookie from profiles.ui_language.
 */
export async function resolveLocale(): Promise<Locale> {
  const cookieStore = await cookies();
  const fromCookie = cookieStore.get(LOCALE_COOKIE)?.value;
  if (isSupportedLocale(fromCookie)) return fromCookie;

  const accept = (await headers()).get("accept-language") ?? "";
  const match = accept
    .split(",")
    .map((part) => part.split(";")[0]?.trim().slice(0, 2).toLowerCase())
    .find(isSupportedLocale);

  return match ?? DEFAULT_LOCALE;
}
