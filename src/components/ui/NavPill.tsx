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
  /** Keep the brand label on one line even on the narrowest screens. Safe
   *  when leftSlot/rightSlot are icon-only, as in the authenticated shell. */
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
        "sticky z-40 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-[env(safe-area-inset-top)] transition-transform duration-300 ease-out motion-reduce:transition-none",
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
            className="flex min-h-11 min-w-0 items-center gap-1 min-[360px]:gap-1.5 sm:gap-3 rounded-full font-display text-[11px] min-[360px]:text-xs sm:text-lg font-bold leading-none text-[#2C2C24] hover:text-[#5D7052] transition-colors border-b-0 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 motion-reduce:transition-none motion-reduce:transform-none"
          >
            <LogoMark
              size={44}
              className="!h-9 !w-9 min-[360px]:!h-10 min-[360px]:!w-10 sm:!h-11 sm:!w-11"
            />
            {/* On very narrow phones the wordmark may wrap at its space so the
                longer translated auth actions still retain their tap area. */}
            <span
              className={cn(
                "whitespace-nowrap",
                !alwaysShowBrandLabel &&
                  "max-[359px]:w-8 max-[359px]:whitespace-normal max-[359px]:text-center",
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
