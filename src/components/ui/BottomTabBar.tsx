"use client";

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

const svgProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

// Icons keyed by destination href. Reuses the dashboard tile glyphs for
// practice / progress / mistakes; home + focus are new simple line icons.
function iconFor(href: string): ReactNode {
  if (href === "/dashboard") {
    return (
      <svg {...svgProps}>
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5 9.5V20h14V9.5" />
        <path d="M10 20v-5h4v5" />
      </svg>
    );
  }
  if (href.startsWith("/dashboard/today")) {
    return (
      <svg {...svgProps}>
        <rect x="6" y="4" width="12" height="16" rx="2" />
        <path d="M9 4h6" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    );
  }
  if (href.startsWith("/dashboard/diagnostics")) {
    return (
      <svg {...svgProps}>
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    );
  }
  if (href.startsWith("/dashboard/mistakes")) {
    return (
      <svg {...svgProps}>
        <circle cx="12" cy="12" r="10" />
        <circle cx="12" cy="12" r="6" />
        <circle cx="12" cy="12" r="2" />
      </svg>
    );
  }
  if (href.startsWith("/classes")) {
    // people glyph
    return (
      <svg {...svgProps}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    );
  }
  // practice (and any other) — the book glyph
  return (
    <svg {...svgProps}>
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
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
