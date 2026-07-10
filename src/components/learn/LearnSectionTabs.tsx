"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";

export type LearnSection = "discover" | "vocab" | "theory";

export interface SectionItem {
  key: LearnSection;
  label: string;
  /** Cross-page navigation (used on the Theory route + for Theory from the feed). */
  href?: string;
  /** In-page toggle (the feed's Discover/Vocabulary tabs). */
  onClick?: () => void;
}

// The Discover / Vocabulary / Theory section nav — a single left-aligned segmented
// control (outlined pill group, active segment filled green), shared by the Learn
// feed and the Theory route so the nav is consistent and never disappears when you
// move between them. On the feed, Discover/Vocabulary are in-page toggles (onClick)
// and Theory is a link; on the Theory route all three are links. Each segment
// renders a <button> when it has onClick, otherwise a <Link>. Sizes to its content
// (w-fit) and scrolls only if a very narrow screen can't hold it.

export function LearnSectionTabs({
  active,
  items,
  className,
}: {
  active: LearnSection;
  items: SectionItem[];
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label="Sections"
      className={cn(
        "no-scrollbar flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-[#DED8CF] bg-[#FEFEFA] p-1 shadow-soft",
        className,
      )}
    >
      {items.map((it) => (
        <Segment key={it.key} item={it} active={it.key === active} />
      ))}
    </div>
  );
}

function Segment({ item, active }: { item: SectionItem; active: boolean }) {
  const cls = cn(
    "whitespace-nowrap rounded-full px-4 py-1.5 text-sm font-semibold transition-colors max-lg:px-4 max-lg:py-2.5",
    active ? "bg-[#5D7052] text-white" : "text-[#45403A] hover:text-[#2C2C24]",
  );
  if (item.onClick) {
    return (
      <button type="button" role="tab" aria-selected={active} onClick={item.onClick} className={cls}>
        {item.label}
      </button>
    );
  }
  return (
    <Link href={item.href ?? "#"} role="tab" aria-selected={active} className={cls}>
      {item.label}
    </Link>
  );
}
