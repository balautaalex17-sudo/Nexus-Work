"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { setLocaleAction } from "@/actions/locale";
import { SUPPORTED_LOCALES, LOCALE_NATIVE_NAMES } from "@/i18n/config";

// Compact always-available language switcher for the nav. Writes the locale
// cookie + profile via setLocaleAction, which revalidates the layout so the
// whole chrome re-renders in the chosen language.
export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const t = useTranslations("common");
  const [pending, startTransition] = useTransition();

  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">{t("language")}</span>
      <select
        aria-label={t("language")}
        value={locale}
        disabled={pending}
        onChange={(event) => {
          const next = event.target.value;
          startTransition(() => {
            void setLocaleAction(next);
          });
        }}
        className={
          "h-9 cursor-pointer rounded-full border border-[#DED8CF]/70 bg-white/70 pl-3 pr-7 text-xs font-bold text-[#2C2C24] outline-none transition-colors hover:border-[#5D7052] focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30 disabled:opacity-60 " +
          className
        }
      >
        {SUPPORTED_LOCALES.map((code) => (
          <option key={code} value={code}>
            {LOCALE_NATIVE_NAMES[code]}
          </option>
        ))}
      </select>
    </label>
  );
}
