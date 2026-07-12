"use client";

import { HugeiconsIcon } from "@hugeicons/react";
import ChevronDownIcon from "@hugeicons/core-free-icons/ChevronDownIcon";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// The Learn Showcase's single trigger — a small pill that doubles as the
// expand/collapse toggle for the frame below. Hover plays the "interactive
// hover button" mechanic (magicui.design/docs/components/interactive-hover-
// button): a dot behind the label expands to fill the pill solid moss while
// the live-pulse label slides right and fades, and a second white label +
// chevron slides in from the right over the fill. The chevron's rotation is
// driven by `expanded`, independent of hover.
//
// Every hover-driven class is gated to `(hover: hover) and (pointer: fine)`
// (same reasoning as .hover-lift in globals.css): Tailwind's `group-hover:`
// compiles to a plain `:hover` selector, and mobile browsers apply `:hover`
// on tap with no matching mouseleave to clear it — so on a touch device the
// fill dot could get stuck mid-transition, showing as a stray dot over the
// label. Gating means touch users just see the default label + a chevron
// that rotates on tap; only real hover gets the fill/label-swap animation.

export function DemoTeaser({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  const t = useTranslations("landing");

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={expanded}
      className={cn(
        "ld-trigger group relative overflow-hidden rounded-full border px-4 py-1.5 text-[13px] font-bold transition-colors duration-300 [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#5D7052] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5D7052]",
        expanded
          ? "border-[#5D7052] bg-[#5D7052]/15 text-[#5D7052]"
          : "border-[#5D7052]/25 bg-[#5D7052]/10 text-[#5D7052]",
      )}
    >
      {/* The fill: invisible (scale-0) at rest, directly behind the
          live-pulse dot so it can never show through the label text —
          expands to cover the whole pill on hover (clipped by the button's
          overflow-hidden) — the mechanic's core illusion. */}
      <span
        aria-hidden
        className="absolute left-4 top-1/2 z-0 h-2 w-2 -translate-y-1/2 scale-0 rounded-full bg-[#5D7052] opacity-0 transition-all duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:left-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:top-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:h-full [@media(hover:hover)_and_(pointer:fine)]:group-hover:w-full [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-y-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:scale-[1.8] [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100"
      />

      {/* Default label: live-pulse dot + copy — slides right and fades on
          hover. Carries a visible chevron so the button reads as an
          accordion trigger at rest too, rotating with `expanded`. */}
      <span className="relative z-10 inline-flex translate-x-0 items-center gap-2 opacity-100 transition-all duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-3 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-0">
        <span className="relative flex h-2 w-2 flex-none" aria-hidden>
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#5D7052] opacity-50" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[#5D7052]" />
        </span>
        {t("learnDemo.demoBadge")}
        <HugeiconsIcon icon={ChevronDownIcon} strokeWidth={2}
          className={cn("h-3.5 w-3.5 flex-none transition-transform duration-300", expanded && "rotate-180")}
          aria-hidden
        />
      </span>

      {/* Hover label: same copy in white + a chevron — slides in from the
          right over the filled dot. */}
      <span className="pointer-events-none absolute inset-0 z-10 flex -translate-x-3 items-center justify-center gap-2 text-white opacity-0 transition-all duration-300 [@media(hover:hover)_and_(pointer:fine)]:group-hover:translate-x-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100">
        {t("learnDemo.demoBadge")}
        <HugeiconsIcon icon={ChevronDownIcon} strokeWidth={2}
          className={cn("h-3.5 w-3.5 flex-none transition-transform duration-300", expanded && "rotate-180")}
          aria-hidden
        />
      </span>
    </button>
  );
}
