"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { setWelcomeLanguageAction } from "@/actions/locale";
import { LOCALE_NATIVE_NAMES, SUPPORTED_LOCALES } from "@/i18n/config";
import { LANGUAGES } from "@/lib/profile/languages";
import { Button } from "@/components/ui/Button";
import { LogoMark } from "@/components/ui/Logo";

const OTHER_LANGUAGES = LANGUAGES.filter(
  ({ code }) => !(SUPPORTED_LOCALES as readonly string[]).includes(code),
);
const SAVE_TIMEOUT_MS = 10_000;

async function saveLanguageWithTimeout(language: string) {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      setWelcomeLanguageAction(language),
      new Promise<never>((_, reject) => {
        timeoutId = setTimeout(
          () => reject(new Error("Language preference save timed out")),
          SAVE_TIMEOUT_MS,
        );
      }),
    ]);
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export function LanguageOnboarding() {
  const t = useTranslations("landing.languageWelcome");
  const router = useRouter();
  const [otherLanguage, setOtherLanguage] = useState("");
  const [pendingLanguage, setPendingLanguage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  function chooseLanguage(language: string) {
    setError(null);
    setPendingLanguage(language);
    startTransition(async () => {
      try {
        const result = await saveLanguageWithTimeout(language);
        if ("error" in result) {
          setError(t("error"));
          setPendingLanguage(null);
          return;
        }
        router.refresh();
      } catch {
        setError(t("error"));
        setPendingLanguage(null);
      }
    });
  }

  return (
    <section
      aria-labelledby="welcome-language-title"
      aria-busy={pending}
      className="fixed inset-0 z-[100] overflow-y-auto bg-[#FDFCF8]"
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(80%_70%_at_8%_8%,rgba(93,112,82,0.14),transparent_68%),radial-gradient(70%_65%_at_100%_100%,rgba(143,94,53,0.12),transparent_72%)]"
      />

      <div className="relative mx-auto flex min-h-[100svh] w-full max-w-6xl flex-col px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
        <div className="flex items-center gap-3">
          <LogoMark size={42} />
          <span className="font-display text-lg font-bold text-[#2C2C24]">Nexas Work</span>
        </div>

        <div className="grid flex-1 items-center gap-10 py-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20 lg:py-12">
          <div className="max-w-lg">
            <p className="mb-4 text-sm font-bold text-[#5D7052]">{t("eyebrow")}</p>
            <h1
              id="welcome-language-title"
              className="mb-5 text-4xl leading-[1.08] tracking-[-0.03em] sm:text-5xl"
            >
              {t("title")}
            </h1>
            <p className="max-w-md text-base leading-relaxed text-[#676256] sm:text-lg">
              {t("body")}
            </p>
          </div>

          <div className="rounded-2xl border border-[#DED8CF] bg-[#FEFEFA]/90 p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2">
              {SUPPORTED_LOCALES.map((code) => (
                <button
                  key={code}
                  type="button"
                  lang={code}
                  disabled={pending}
                  onClick={() => chooseLanguage(code)}
                  className="group flex min-h-20 items-center gap-4 rounded-xl border border-[#DED8CF] bg-white px-4 py-3 text-left outline-none transition-[border-color,background-color,transform] duration-200 hover:border-[#5D7052] hover:bg-[#5D7052]/5 active:scale-[0.98] focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/35 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F0EBE5] font-mono text-xs font-bold uppercase text-[#5D7052] group-hover:bg-[#5D7052] group-hover:text-white">
                    {code}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-bold text-[#2C2C24]">
                      {pendingLanguage === code ? t("saving") : LOCALE_NATIVE_NAMES[code]}
                    </span>
                    <span className="block text-xs text-[#676256]">{t("interfaceAvailable")}</span>
                  </span>
                </button>
              ))}
            </div>

            <details className="group mt-4 border-t border-dashed border-[#DED8CF] pt-2">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 rounded-lg px-2 text-sm font-bold text-[#5D7052] outline-none hover:bg-[#5D7052]/5 focus-visible:ring-2 focus-visible:ring-[#5D7052]/35 [&::-webkit-details-marker]:hidden">
                <span>{t("more")}</span>
                <span
                  aria-hidden
                  className="text-lg transition-transform duration-200 group-open:rotate-45 motion-reduce:transition-none"
                >
                  +
                </span>
              </summary>

              <form
                className="mt-3 rounded-xl bg-[#F0EBE5]/65 p-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  if (otherLanguage) chooseLanguage(otherLanguage);
                }}
              >
                <p className="mb-4 text-sm leading-relaxed text-[#676256]">{t("moreHint")}</p>
                <label
                  htmlFor="welcome-native-language"
                  className="mb-2 block text-sm font-bold text-[#2C2C24]"
                >
                  {t("selectLabel")}
                </label>
                <select
                  id="welcome-native-language"
                  value={otherLanguage}
                  disabled={pending}
                  onChange={(event) => setOtherLanguage(event.target.value)}
                  className="h-12 w-full rounded-xl border border-[#CFC7BC] bg-white px-4 text-sm text-[#2C2C24] outline-none focus-visible:border-[#5D7052] focus-visible:ring-2 focus-visible:ring-[#5D7052]/30"
                >
                  <option value="">{t("selectPlaceholder")}</option>
                  {OTHER_LANGUAGES.map(({ code, label }) => (
                    <option key={code} value={code}>
                      {label}
                    </option>
                  ))}
                </select>
                <Button
                  type="submit"
                  disabled={!otherLanguage || pending}
                  className="mt-4 w-full"
                >
                  {pendingLanguage === otherLanguage ? t("saving") : t("continue")}
                </Button>
              </form>
            </details>

            <p className="mt-4 px-2 text-center text-xs text-[#676256]">{t("later")}</p>
            <div className="min-h-6" aria-live="polite">
              {error ? (
                <p className="mt-2 text-center text-sm font-bold text-[#A85448]">{error}</p>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
