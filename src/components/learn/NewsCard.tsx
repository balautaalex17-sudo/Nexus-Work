"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Clock } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { FeedArticle } from "@/lib/teaching/feedTypes";

// One explore card, in three variants that build the editorial-portal rhythm
// (big featured story + quick-scan rail + card grid), all inside the feed's
// dark media well:
//
// - "hero"     — the featured story: a deep warm-ink card with a large photo
//                and a big Fraunces headline on its own dark panel. On lg+ it
//                fills the 2-column cell beside the rail (image flexes to match
//                the rail's height); below lg it's a fixed-ratio full-width card.
// - "compact"  — a quick-scan row (cream): headline + source left, small
//                thumbnail right. Fills the desktop rail beside the hero and
//                reads as an Apple-News-style list row on phones.
// - "standard" — the Discover card: image on top, headline on the card's own
//                cream surface BELOW the image (never overlaid, always legible).
//
// Headlines never sit on photos (arbitrary news images make overlaid text
// unreadable). An inset ring bounds white-background logo images so they don't
// vanish into the light surfaces. Every variant is one big tap target with an
// :active press state (.hover-lift is pointer-gated, so it gives no touch
// feedback). `reason` is the optional "why you're seeing this" chip (For-you).

export type NewsCardVariant = "standard" | "hero" | "compact";

export function NewsCard({
  item,
  variant = "standard",
}: {
  item: FeedArticle;
  variant?: NewsCardVariant;
}) {
  const t = useTranslations("learn");
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = Boolean(item.image) && !imgFailed;
  const initial = (item.source || "N").trim().charAt(0).toUpperCase();

  if (variant === "hero") {
    return (
      <Link
        href={`/learn/read/${item.id}`}
        className="hover-lift group flex h-full flex-col overflow-hidden rounded-[1.5rem] bg-[#2E2A22] ring-1 ring-white/[0.07] transition-[transform,opacity] duration-100 active:scale-[0.99] active:opacity-90"
      >
        <div className="relative w-full flex-none overflow-hidden bg-[#1C1915] aspect-[16/9] lg:aspect-auto lg:min-h-[280px] lg:flex-1">
          {showImg ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={item.image!}
              alt=""
              aria-hidden
              onError={() => setImgFailed(true)}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
          )}
        </div>
        <div className="flex-none p-4 sm:p-5">
          {item.reason && (
            <span className="mb-2.5 inline-flex max-w-full items-center truncate rounded-full bg-[#8FA37E]/15 px-2.5 py-0.5 text-[11px] font-bold text-[#C6D2B9]">
              {item.reason}
            </span>
          )}
          <h3 className="font-display text-[1.35rem] font-bold leading-snug text-[#F5F1E6] line-clamp-3 sm:text-2xl lg:text-[1.65rem]">
            {item.title}
          </h3>
          <SourceRow
            initial={initial}
            source={item.source}
            minutes={t("feed.readMinutes", { minutes: item.minutes })}
            dark
          />
        </div>
      </Link>
    );
  }

  if (variant === "compact") {
    return (
      <Link
        href={`/learn/read/${item.id}`}
        className="hover-lift group flex items-center gap-3 rounded-[1.25rem] bg-[#FBFAF4] p-3.5 shadow-soft transition-[transform,opacity] duration-100 active:scale-[0.98] active:opacity-90"
      >
        <div className="min-w-0 flex-1">
          {item.reason && (
            <span className="mb-1.5 inline-flex max-w-full items-center truncate rounded-full bg-[#5D7052]/10 px-2 py-px text-[10px] font-bold text-[#5D7052]">
              {item.reason}
            </span>
          )}
          <h3 className="font-display text-[15px] font-bold leading-snug text-[#2C2C24] line-clamp-3">
            {item.title}
          </h3>
          <SourceRow
            initial={initial}
            source={item.source}
            minutes={t("feed.readMinutes", { minutes: item.minutes })}
            small
          />
        </div>
        {showImg && (
          <div className="relative h-[76px] w-[104px] flex-none overflow-hidden rounded-xl bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={item.image!}
              alt=""
              aria-hidden
              loading="lazy"
              onError={() => setImgFailed(true)}
              className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
            />
          </div>
        )}
      </Link>
    );
  }

  return (
    <Link
      href={`/learn/read/${item.id}`}
      className="hover-lift group block overflow-hidden rounded-[1.25rem] bg-[#FEFEFA] shadow-soft transition-[transform,opacity] duration-100 active:scale-[0.98] active:opacity-90"
    >
      <div className="relative aspect-[16/10] w-full bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]">
        {showImg ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image!}
            alt=""
            aria-hidden
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
        )}
      </div>

      <div className="p-4">
        {item.reason && (
          <span className="mb-2 inline-flex max-w-full items-center truncate rounded-full bg-[#5D7052]/10 px-2.5 py-0.5 text-[11px] font-bold text-[#5D7052]">
            {item.reason}
          </span>
        )}
        <h3 className="font-display text-[1.15rem] font-bold leading-snug text-[#2C2C24] line-clamp-3">
          {item.title}
        </h3>
        <SourceRow
          initial={initial}
          source={item.source}
          minutes={t("feed.readMinutes", { minutes: item.minutes })}
        />
      </div>
    </Link>
  );
}

// The source byline: letter avatar + source name + read time. Dark flips the
// palette for the hero's ink panel; small tightens it for the compact rows.
function SourceRow({
  initial,
  source,
  minutes,
  dark = false,
  small = false,
}: {
  initial: string;
  source: string;
  minutes: string;
  dark?: boolean;
  small?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2 font-medium",
        small ? "mt-2 text-xs" : "mt-3 text-[13px]",
        dark ? "text-[#A8A395]" : "text-[#65645C]",
      )}
    >
      <span
        className={cn(
          "flex flex-none items-center justify-center rounded-full font-bold",
          small ? "h-5 w-5 text-[10px]" : "h-6 w-6 text-[11px]",
          dark ? "bg-white/10 text-[#D8D3C4]" : "bg-[#5D7052]/12 text-[#5D7052]",
        )}
      >
        {initial}
      </span>
      <span className="truncate">{source}</span>
      <span aria-hidden>·</span>
      <Clock size={small ? 12 : 13} weight="bold" aria-hidden className="flex-none" />
      <span className="whitespace-nowrap">{minutes}</span>
    </div>
  );
}
