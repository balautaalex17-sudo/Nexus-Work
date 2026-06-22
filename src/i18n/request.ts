import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE, NAMESPACES } from "./config";
import { resolveLocale } from "./locale";

// Load one namespace file for a locale, falling back to the English source,
// then to an empty object if the namespace doesn't exist yet (so a not-yet-
// translated surface degrades to English / blank rather than crashing).
async function loadNamespace(locale: string, namespace: string) {
  try {
    return (await import(`../../messages/${locale}/${namespace}.json`)).default;
  } catch {
    try {
      return (await import(`../../messages/${DEFAULT_LOCALE}/${namespace}.json`)).default;
    } catch {
      return {};
    }
  }
}

// next-intl request config (App Router, no i18n routing). The active locale
// comes from the cookie/Accept-Language resolver; messages are assembled from
// the per-namespace catalog files.
export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  const entries = await Promise.all(
    NAMESPACES.map(async (ns) => [ns, await loadNamespace(locale, ns)] as const),
  );
  return { locale, messages: Object.fromEntries(entries) };
});
