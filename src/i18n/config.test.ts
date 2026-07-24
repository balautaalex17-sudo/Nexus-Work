import { describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  interfaceLocaleForNativeLanguage,
  isSupportedLocale,
} from "@/i18n/config";
import { isKnownLanguageCode } from "@/lib/profile/languages";

describe("first-visit language resolution", () => {
  it.each(["en", "ro", "es", "fr"])(
    "uses the matching interface catalog for %s",
    (language) => {
      expect(interfaceLocaleForNativeLanguage(language)).toBe(language);
      expect(isSupportedLocale(language)).toBe(true);
    },
  );

  it("keeps an international native language while falling back to English UI", () => {
    expect(isKnownLanguageCode("de")).toBe(true);
    expect(interfaceLocaleForNativeLanguage("de")).toBe(DEFAULT_LOCALE);
  });

  it("rejects unknown language codes", () => {
    expect(isKnownLanguageCode("not-a-language")).toBe(false);
  });
});
