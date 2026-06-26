"use client";

import { BookOpen, House, Plant, Target, Users } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { NavLink } from "@/components/ui/NavPill";

// Fixed bottom tab bar for primary navigation on phones (md:hidden — desktop
// keeps the top NavPill). Mirrors NavPill's longest-prefix active-href logic and
// optimistic highlight so the active tab matches the rest of the app exactly.
// Labels arrive already-localized via `links` (the same array the shell passes to
// NavPill), so this adds no new i18n strings.

// Icons keyed by destination href: a house for the Dashboard, plus simple
// glyphs for mistakes / classes; practice falls through to the book glyph.
function iconFor(href: string): ReactNode {
  if (href === "/dashboard") return <House size={22} weight="regular" />;
  if (href === "/learn") return <Plant size={22} weight="regular" />;
  if (href.startsWith("/dashboard/mistakes")) return <Target size={22} weight="regular" />;
  if (href.startsWith("/classes")) return <Users size={22} weight="regular" />;
  // practice (and any other) — the book glyph
  return <BookOpen size={22} weight="regular" />;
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
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-[#DED8CF]/70 bg-white/85 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="flex items-stretch justify-around">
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
                  "flex min-h-[56px] flex-col items-center justify-center gap-1 px-1 py-2 text-[11px] font-bold leading-none transition-colors border-b-0",
                  active ? "text-[#5D7052]" : "text-[#78786C]",
                )}
              >
                <span
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full transition-colors",
                    active && "bg-[#5D7052]/12",
                  )}
                >
                  {iconFor(l.href)}
                </span>
                <span className="max-w-full truncate">{l.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
