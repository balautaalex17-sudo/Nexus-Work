"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import BellIcon from "@hugeicons/core-free-icons/BellIcon";
import CheckmarkCircle02Icon from "@hugeicons/core-free-icons/CheckmarkCircle02Icon";
import { pushSupported, subscribeToPush } from "@/lib/teaching/push/client";

// The "Stay informed" sidebar card — the honest replacement for the mockup's
// newsletter box (the app has no email infrastructure): Web Push opt-in on this
// device, built directly on the existing push client machinery. Renders nothing
// when push is unsupported (iOS Safari outside the installed PWA) or already
// denied — a card that can't do anything shouldn't be shown.

type CardState = "hidden" | "idle" | "busy" | "on" | "error";

export function StayInformedCard() {
  const t = useTranslations("learn");
  const [state, setState] = useState<CardState>("hidden");

  useEffect(() => {
    if (!pushSupported() || Notification.permission === "denied") return;
    setState(Notification.permission === "granted" ? "on" : "idle");
  }, []);

  const enable = async () => {
    setState("busy");
    const outcome = await subscribeToPush();
    if (outcome === "ok") setState("on");
    else if (outcome === "denied" || outcome === "unsupported") setState("hidden");
    else setState("error");
  };

  if (state === "hidden") return null;

  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-5 shadow-soft">
      <p className="font-display text-lg font-bold text-[#2C2C24]">{t("portal.stayInformed")}</p>
      <p className="mt-1 text-sm leading-relaxed text-[#65645C]">{t("portal.stayInformedBody")}</p>
      {state === "on" ? (
        <p className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-[#5D7052]">
          <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} strokeWidth={2.25} aria-hidden /> {t("portal.notificationsOn")}
        </p>
      ) : (
        <>
          <button
            type="button"
            onClick={enable}
            disabled={state === "busy"}
            className="mt-3 inline-flex items-center gap-2 rounded-full bg-[#5D7052] px-4 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#4A5A41] active:scale-[0.98] disabled:opacity-60"
          >
            <HugeiconsIcon icon={BellIcon} size={15} strokeWidth={2} aria-hidden />
            {t("portal.enableNotifications")}
          </button>
          {state === "error" && (
            <p className="mt-2 text-xs text-[#B0684C]">{t("portal.notificationsError")}</p>
          )}
        </>
      )}
    </div>
  );
}
