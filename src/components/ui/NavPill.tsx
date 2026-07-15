"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useHideOnScroll } from "@/lib/useHideOnScroll";
import { LogoMark } from "@/components/ui/Logo";

export interface NavLink {
  href: string;
  label: string;
}

interface NavPillProps {
  links?: NavLink[];
  brandHref?: string;
  brandLabel?: string;
  leftSlot?: ReactNode;
  rightSlot?: ReactNode;
  candidateEmail?: string;
  /** Dock the pill flush to the very top edge instead of the default 16px
   *  floating offset. Used by the landing so the page opens with the nav at
   *  the top (sticky `top-4` shifts the pill down even at scroll 0). */
  flushTop?: boolean;
  /** Skip the <400px brand-label hiding. Safe when leftSlot/rightSlot are
   *  icon-only (the authenticated app shell) — the width guard exists only
   *  for the landing's text auth links (Log in / Sign up in RO/ES). */
  alwaysShowBrandLabel?: boolean;
}

export function NavPill({
  links = [],
  brandHref = "/",
  brandLabel = "Nexas Work",
  leftSlot,
  rightSlot,
  candidateEmail,
  flushTop = false,
  alwaysShowBrandLabel = false,
}: NavPillProps) {
  const router = useRouter();
  const [optimisticHref, setOptimisticHref] = useState<string | null>(null);
  const pathname = usePathname();
  // On phones, slide the top bar away on scroll-down and bring it back on
  // scroll-up (native pattern). Desktop keeps it pinned (md: below).
  const hidden = useHideOnScroll();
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
    if (brandHref) router.prefetch(brandHref);
  }, [brandHref, links, router]);

  return (
    <div
      className={cn(
        "sticky z-40 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-[env(safe-area-inset-top)] transition-transform duration-300 ease-out",
        flushTop ? "top-0" : "top-4",
        hidden && "max-md:-translate-y-[250%]",
      )}
    >
      <nav
        className={cn(
          "flex items-center justify-between gap-2 sm:gap-4 rounded-full border border-[#DED8CF]/60 px-2.5 py-2 sm:px-5 md:grid md:grid-cols-[1fr_auto_1fr] md:py-3",
          "bg-white/70 backdrop-blur-md shadow-soft",
        )}
      >
        <div className="flex items-center gap-2 justify-self-start">
          <Link
            href={brandHref}
            className="flex items-center gap-1.5 sm:gap-3 font-display text-sm sm:text-lg font-bold text-[#2C2C24] hover:text-[#5D7052] transition-colors border-b-0 active:scale-[0.96]"
          >
            <LogoMark size={44} />
            {/* Long-locale nav labels (RO "Autentificare"/ES "Iniciar sesión") need
                the width on narrow phones; the LogoMark stays as the brand. */}
            <span
              className={cn(
                "whitespace-nowrap",
                !alwaysShowBrandLabel && "hidden min-[400px]:inline",
              )}
            >
              {brandLabel}
            </span>
          </Link>
          {leftSlot}
        </div>

        <div className="hidden items-center gap-1 md:flex md:justify-self-center">
          {links.map((l) => {
            const active = activeHref === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                prefetch
                className={cn(
                  "px-4 py-2 rounded-full text-sm font-bold transition-all duration-200 border-b-0",
                  active
                    ? "bg-[#5D7052]/10 text-[#5D7052]"
                    : "text-[#2C2C24]/80 hover:text-[#5D7052] hover:bg-[#5D7052]/5",
                )}
                onClick={() => setOptimisticHref(l.href)}
                onMouseEnter={() => router.prefetch(l.href)}
                onFocus={() => router.prefetch(l.href)}
              >
                {l.label}
              </Link>
            );
          })}
        </div>

        <div className="flex items-center gap-2 justify-self-end">
          {/* a11y pass 2026-07-11: this text was #78786C (4.42:1), missed WCAG AA by a hair; darkened to #676256 */}
          {candidateEmail ? (
            <span className="hidden lg:inline text-xs text-[#676256] font-semibold px-3">
              {candidateEmail}
            </span>
          ) : null}
          {/* Log out (rightSlot) is visible on mobile now that primary nav lives
              in the bottom tab bar; the mobile hamburger + drawer are removed. */}
          <div className="flex items-center gap-1.5 sm:gap-2">{rightSlot}</div>
        </div>
      </nav>
    </div>
  );
}
