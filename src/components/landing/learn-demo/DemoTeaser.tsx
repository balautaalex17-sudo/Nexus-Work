"use client";

import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// The Learn Showcase's collapsed default state: a single accordion header
// (subhead + chevron) that expands into the full interactive frame below it.
// Styled after FaqAccordion's row (same chevron rotation), left-aligned only —
// no preview card, no network dependency.

export function DemoTeaser({ onExpand }: { onExpand: () => void }) {
  const t = useTranslations("landing");

  return (
    <button
      type="button"
      onClick={onExpand}
      aria-expanded={false}
      className="flex w-full items-center justify-between gap-4 rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] px-5 py-5 text-left shadow-soft transition-colors hover:border-[#5D7052]/40 sm:px-7 md:py-6"
    >
      <span className="flex flex-col gap-1">
        <span className="font-display text-[16px] font-semibold text-[#2C2C24]">{t("learnDemo.teaserButton")}</span>
        <span className="text-[14px] font-medium leading-relaxed text-[#78786C]">{t("learnDemo.teaserSubhead")}</span>
      </span>
      <CaretDown weight="bold" className={cn("faq-chevron h-5 w-5 flex-none text-[#5D7052]")} aria-hidden />
    </button>
  );
}
