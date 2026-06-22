import { getRequestConfig } from "next-intl/server";
import { DEFAULT_LOCALE } from "./config";
import { resolveLocale } from "./locale";

// next-intl request config (App Router, no i18n routing). The active locale
// comes from the cookie/Accept-Language resolver, and the matching catalog is
// loaded dynamically. A missing catalog falls back to the English source.
export default getRequestConfig(async () => {
  const locale = await resolveLocale();
  try {
    const messages = (await import(`../../messages/${locale}.json`)).default;
    return { locale, messages };
  } catch {
    const messages = (await import(`../../messages/${DEFAULT_LOCALE}.json`)).default;
    return { locale: DEFAULT_LOCALE, messages };
  }
});
