// Supported UI locales for interface translation. Client-safe (no server
// imports) so both the language switcher and settings form can import it.
// English is the source-of-truth catalog; the rest derive from it.
export const SUPPORTED_LOCALES = ["en", "ro", "es", "fr"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";

// Native names shown in the language switcher (each in its own language).
export const LOCALE_NATIVE_NAMES: Record<Locale, string> = {
  en: "English",
  ro: "Română",
  es: "Español",
  fr: "Français",
};

export function isSupportedLocale(value: string | undefined | null): value is Locale {
  return typeof value === "string" && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function interfaceLocaleForNativeLanguage(language: string): Locale {
  return isSupportedLocale(language) ? language : DEFAULT_LOCALE;
}

// Message catalogs are split per namespace (one file per surface) so parallel
// translation work touches disjoint files. request.ts merges these into a
// single message tree; the parity check diffs each locale's namespaces vs en.
export const NAMESPACES = [
  "common",
  "nav",
  "settings",
  "auth",
  "dashboard",
  "practice",
  "parts",
  "errors",
  "print",
  "pwa",
  "classroom",
  "mistakes",
  "learn",
  "landing",
  "tours",
] as const;

// Cookie name next-intl + the resolver use as the SSR source of truth.
export const LOCALE_COOKIE = "NEXT_LOCALE";

// Set by the signed-in language onboarding screen. This is separate from NEXT_LOCALE
// because a learner can choose a native language whose UI catalog is not
// available yet; in that case the interface safely falls back to English.
export const NATIVE_LANGUAGE_COOKIE = "NEXAS_NATIVE_LANGUAGE";
