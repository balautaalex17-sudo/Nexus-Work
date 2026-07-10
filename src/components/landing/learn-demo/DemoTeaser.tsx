"use client";

import { CaretDown } from "@phosphor-icons/react/dist/ssr";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// The Learn Showcase's persistent header: a premium invitation that stays put
// whether the demo is open or closed, doubling as the expand/collapse toggle.
// Left-aligned content, a live-pulse dot echoing the badge above the frame, and
// a circular moss chevron chip that fills on hover and rotates to point UP once
// the demo is open (the "pull the demo back up" control). The 0fr->1fr collapse
// mechanics own the frame's height below it; this component only owns its own
// hover/idle look. No preview card, no network dependency.

export function DemoTeaser({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  const t = useTranslations("landing");

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      className="ld-teaser group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] px-5 py-5 text-left shadow-soft transition-colors hover:border-[#5D7052]/45 sm:px-7 md:py-7"
    >
      {/* Moss sheen that sweeps in on hover — a single subtle wash, not a loop. */}
      <span className="ld-teaser-sheen pointer-events-none absolute inset-0" aria-hidden />

      <span className="relative flex min-w-0 flex-col items-start gap-1.5">
        <span className="inline-flex items-center gap-2">
          <span className="relative flex h-2 w-2 flex-none" aria-hidden>
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5D7052] opacity-50" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#5D7052]" />
          </span>
          <span className="font-display text-[18px] font-semibold text-[#2C2C24] transition-colors group-hover:text-[#3F4F37] md:text-[20px]">
            {t("learnDemo.teaserButton")}
          </span>
        </span>
        <span className="text-[14px] font-medium leading-relaxed text-[#78786C]">{t("learnDemo.teaserSubhead")}</span>
      </span>

      <span className="ld-teaser-chip relative flex h-10 w-10 flex-none items-center justify-center rounded-full border border-[#5D7052]/25 bg-[#5D7052]/10">
        <CaretDown
          weight="bold"
          className={cn("faq-chevron h-4 w-4 text-[#5D7052] transition-colors group-hover:text-white", expanded && "open")}
          aria-hidden
        />
      </span>
    </button>
  );
}
