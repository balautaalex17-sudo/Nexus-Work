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

// The Discover / Vocabulary / Theory section nav, shared by the Learn feed and the
// Theory route so it never disappears when you move between them. On the feed,
// Discover/Vocabulary are in-page toggles (onClick) and Theory is a link; on the
// Theory route all three are links. Desktop = text tabs with a green underline on
// the active one (sits in the header row); mobile = a bordered tab row. Each item
// renders a <button> when it has onClick, otherwise a <Link>.

export function LearnSectionTabsDesktop({ active, items }: { active: LearnSection; items: SectionItem[] }) {
  return (
    <nav className="hidden items-center gap-6 lg:flex" aria-label="Sections">
      {items.map((it) => (
        <DesktopTab key={it.key} item={it} active={it.key === active} />
      ))}
    </nav>
  );
}

export function LearnSectionTabsMobile({ active, items }: { active: LearnSection; items: SectionItem[] }) {
  return (
    <div className="flex gap-5 border-b border-[#E6DCCD] lg:hidden">
      {items.map((it) => (
        <MobileTab key={it.key} item={it} active={it.key === active} />
      ))}
    </div>
  );
}

function DesktopTab({ item, active }: { item: SectionItem; active: boolean }) {
  const cls = cn(
    "relative pb-1 text-sm font-bold transition-colors",
    active ? "text-[#2C2C24]" : "text-[#A6A192] hover:text-[#45403A]",
  );
  const underline = active ? (
    <span className="absolute inset-x-0 -bottom-0.5 h-0.5 rounded-full bg-[#5D7052]" aria-hidden />
  ) : null;
  if (item.onClick) {
    return (
      <button type="button" onClick={item.onClick} aria-pressed={active} className={cls}>
        {item.label}
        {underline}
      </button>
    );
  }
  return (
    <Link href={item.href ?? "#"} aria-current={active ? "page" : undefined} className={cls}>
      {item.label}
      {underline}
    </Link>
  );
}

function MobileTab({ item, active }: { item: SectionItem; active: boolean }) {
  const cls = cn(
    "relative -mb-px border-b-2 pb-2.5 text-sm font-bold transition-colors",
    active ? "border-[#5D7052] text-[#2C2C24]" : "border-transparent text-[#A6A192] hover:text-[#45403A]",
  );
  if (item.onClick) {
    return (
      <button type="button" onClick={item.onClick} className={cls}>
        {item.label}
      </button>
    );
  }
  return (
    <Link href={item.href ?? "#"} aria-current={active ? "page" : undefined} className={cls}>
      {item.label}
    </Link>
  );
}
