"use client";

import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import Home01Icon from "@hugeicons/core-free-icons/Home01Icon";
import Mortarboard02Icon from "@hugeicons/core-free-icons/Mortarboard02Icon";
import Alert01Icon from "@hugeicons/core-free-icons/Alert01Icon";
import UserMultipleIcon from "@hugeicons/core-free-icons/UserMultipleIcon";
import BookOpen01Icon from "@hugeicons/core-free-icons/BookOpen01Icon";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { NavLink } from "@/components/ui/NavPill";

// Fixed bottom tab bar for primary navigation on phones (md:hidden — desktop
// keeps the top NavPill). Mirrors NavPill's longest-prefix active-href logic and
// optimistic highlight so the active tab matches the rest of the app exactly.
// Labels arrive already-localized via `links` (the same array the shell passes to
// NavPill), so this adds no new i18n strings.
//
// Visual: a floating pill inset from the screen edges (hugeicons.com's mobile
// nav reference) rather than an edge-to-edge bar — icon above label, active
// item recolored, no per-item background chip. Sits inside the SAME 4rem
// reserved height every page already pads for (PaperShell, PracticeSelectorForm,
// SettingsForm), so no other file's bottom-padding math needs to change.

// Icons keyed by destination href: a house for the Dashboard, plus simple
// glyphs for mistakes / classes; practice falls through to the book glyph.
function iconFor(href: string): IconSvgElement {
  if (href === "/dashboard") return Home01Icon;
  if (href === "/learn") return Mortarboard02Icon;
  if (href.startsWith("/dashboard/mistakes")) return Alert01Icon;
  if (href.startsWith("/classes")) return UserMultipleIcon;
  // practice (and any other) — the book glyph
  return BookOpen01Icon;
}

export function BottomTabBar({ links }: { links: NavLink[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const [optimisticHref, setOptimisticHref] = useState<string | null>(null);

  const routeActiveHref =
    links
      .filter((l) => pathname === l.href || pathname?.startsWith(l.href + "/"))
      .sort((a, b) => b.href.length - a.href.length)[0]?.href ?? null;
  const activeHref = optimisticHref ?? routeActiveHref;

  useEffect(() => {
    setOptimisticHref(null);
  }, [pathname]);

  useEffect(() => {
    for (const link of links) router.prefetch(link.href);
  }, [links, router]);

  return (
    <nav
      aria-label="Primary"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 px-3 pb-[calc(0.5rem+env(safe-area-inset-bottom))] pt-1.5"
    >
      <ul className="flex items-stretch justify-around rounded-[1.5rem] border border-black/[0.06] bg-white/90 shadow-[0_10px_30px_rgba(44,44,36,0.12)] backdrop-blur-xl">
        {links.map((l) => {
          const active = activeHref === l.href;
          return (
            <li key={l.href} className="flex-1">
              <Link
                href={l.href}
                prefetch
                onClick={() => setOptimisticHref(l.href)}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-[52px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[10px] font-bold leading-none transition-colors",
                  active ? "text-[#5D7052]" : "text-[#9A9384]",
                )}
              >
                <HugeiconsIcon icon={iconFor(l.href)} size={22} strokeWidth={active ? 2 : 1.5} aria-hidden />
                <span className="max-w-full truncate">{l.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
