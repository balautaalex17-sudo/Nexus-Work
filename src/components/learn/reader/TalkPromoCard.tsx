"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Chat01Icon from "@hugeicons/core-free-icons/Chat01Icon";

export function TalkPromoCard({
  articleId,
  tourAnchor = false,
}: {
  articleId: string;
  /** This component mounts twice per page (mobile inline + desktop sidebar,
   * toggled by CSS not conditional rendering) — BOTH call sites carry the
   * walkthrough-tour anchor so the currently-visible one is always found;
   * TourProvider's `visibleTarget` resolves the duplicate `data-tour` selector
   * to whichever instance is actually rendered for the viewport. */
  tourAnchor?: boolean;
}) {
  const t = useTranslations("learn");

  return (
    <div className="rounded-[1.5rem] bg-[#24211B] p-5 ring-1 ring-white/[0.07]">
      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#A8A395]">
        {t("reader.talkPromoEyebrow")}
      </p>
      <p className="mt-1.5 font-display text-lg font-bold text-[#F5F1E6]">{t("reader.nowTalkTitle")}</p>
      <p className="mt-1 text-sm leading-relaxed text-[#A8A395]">{t("reader.nowTalkBody")}</p>
      <Link
        href={`/learn/talk/${articleId}`}
        {...(tourAnchor ? { "data-tour": "learn-talk" } : {})}
        className="mt-3.5 inline-flex items-center gap-2 rounded-full bg-[#F5F1E6] px-4 py-2.5 text-sm font-bold text-[#2C2C24] transition-colors hover:bg-white active:scale-[0.98]"
      >
        <HugeiconsIcon icon={Chat01Icon} size={16} strokeWidth={2.25} aria-hidden />
        {t("reader.talkAbout")}
      </Link>
    </div>
  );
}
