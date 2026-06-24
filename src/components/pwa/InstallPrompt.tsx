"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

// beforeinstallprompt is non-standard (Chromium only) and not in lib.dom yet.
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

// A subtle, dismissible install banner. It is mounted high in the app shell so
// it can catch `beforeinstallprompt` (which fires once on load), but it renders
// NOTHING unless the app is genuinely installable (Chromium fired the event) or
// the visitor is on iOS Safari (which has no event, so we show manual Share ->
// Add to Home Screen instructions). It self-hides when already running
// standalone or after the app is installed. Non-fixed (flows at the top of the
// page) so it never overlaps the sticky nav or the practice "Begin" bar.
export function InstallPrompt() {
  const t = useTranslations("pwa");
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [showIOSHelp, setShowIOSHelp] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const nav = window.navigator as Navigator & { standalone?: boolean };
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches || nav.standalone === true;
    if (standalone) {
      setDismissed(true);
      return;
    }

    const onPrompt = (e: Event) => {
      e.preventDefault(); // stop Chrome's mini-infobar; we drive the install
      setDeferred(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setDeferred(null);
      setDismissed(true);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    // iOS Safari (incl. iPadOS) supports installable PWAs but has no
    // beforeinstallprompt, so detect it to surface manual instructions.
    const ua = nav.userAgent;
    const ios = /iphone|ipad|ipod/i.test(ua);
    const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|android/i.test(ua);
    if (ios && isSafari) setIsIOS(true);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (dismissed) return null;
  if (!deferred && !isIOS) return null;

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    await deferred.userChoice;
    setDeferred(null);
    setDismissed(true);
  }

  return (
    <div className="mx-auto mb-4 w-full max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-[#DED8CF]/70 bg-white/80 px-5 py-3 shadow-soft backdrop-blur-md">
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-bold text-[#2C2C24]">{t("bannerTitle")}</p>
          <p className="text-sm text-[#78786C]">{t("bannerBody")}</p>
          {showIOSHelp ? (
            <p className="mt-2 text-sm font-semibold text-[#5D7052]">{t("iosInstructions")}</p>
          ) : null}
        </div>
        <div className="flex items-center gap-2">
          {deferred ? (
            <button
              type="button"
              onClick={install}
              className="h-11 rounded-full bg-[#5D7052] px-5 text-sm font-bold text-[#F3F4F1] shadow-soft transition-all duration-200 hover:bg-[#486040] active:scale-[0.97]"
            >
              {t("install")}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowIOSHelp((v) => !v)}
              className="h-11 rounded-full border-2 border-[#C18C5D] px-5 text-sm font-bold text-[#C18C5D] transition-all duration-200 hover:bg-[#C18C5D]/10 active:scale-[0.97]"
            >
              {t("howToInstall")}
            </button>
          )}
          <button
            type="button"
            onClick={() => setDismissed(true)}
            aria-label={t("dismiss")}
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#78786C] transition-colors hover:bg-[#5D7052]/10 hover:text-[#5D7052]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="6" y1="6" x2="18" y2="18" />
              <line x1="6" y1="18" x2="18" y2="6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
