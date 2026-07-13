// Client-safe: the supported Learn CONTENT languages (the language the news feed +
// lessons are IN) + locale/name helpers. Kept small and free of server imports so
// both the feed's language <select> (client) and the server pipeline import it.
// This is distinct from the interface language and the native/gloss language.

export const LEARN_LANGUAGES = [
  { code: "en", label: "English", name: "English" },
  { code: "es", label: "Español", name: "Spanish" },
  { code: "fr", label: "Français", name: "French" },
  { code: "de", label: "Deutsch", name: "German" },
] as const;

export type LearnLangCode = (typeof LEARN_LANGUAGES)[number]["code"];

const DEFAULT_LEARN_LANG: LearnLangCode = "en";

export function isLearnLang(code: string | null | undefined): code is LearnLangCode {
  return !!code && LEARN_LANGUAGES.some((l) => l.code === code);
}

export function normalizeLearnLang(code: string | null | undefined): LearnLangCode {
  return isLearnLang(code) ? code : DEFAULT_LEARN_LANG;
}

/** The language NAME used in AI leveling / translation prompts ("Spanish", …). */
export function learnLangName(code: string): string {
  return LEARN_LANGUAGES.find((l) => l.code === code)?.name ?? "English";
}

/** Bing News RSS locale params per content language (biases sources to that language). */
export function bingLocale(code: string): { cc: string; mkt: string; setlang: string } {
  switch (code) {
    case "es":
      return { cc: "ES", mkt: "es-ES", setlang: "es-ES" };
    case "fr":
      return { cc: "FR", mkt: "fr-FR", setlang: "fr-FR" };
    case "de":
      return { cc: "DE", mkt: "de-DE", setlang: "de-DE" };
    default:
      return { cc: "US", mkt: "en-US", setlang: "en-US" };
  }
}

/** Default content language from the learner's exam (DELE→es, DELF/DALF→fr, else en). */
export function contentLanguageForExam(exam: string | null | undefined): LearnLangCode {
  if (!exam) return "en";
  if (exam.startsWith("DELE")) return "es";
  if (exam.startsWith("DELF") || exam.startsWith("DALF")) return "fr";
  if (exam.startsWith("GOETHE")) return "de";
  return "en";
}
