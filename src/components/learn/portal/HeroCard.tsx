"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import type { FeedArticle } from "@/lib/teaching/feedTypes";
import { emitTourEvent } from "@/components/tours/tourBus";
import { BookmarkButton } from "./BookmarkButton";
import { MetaRow, categoryOf } from "./StoryTiles";

// The featured hero: headline OVER the photo with a heavy scrim, per the
// reference mockups (the one deliberate exception to the headline-below-image
// house rule — hero only, always photo-gated). Legibility on ANY image
// (including white publisher logos) is guaranteed structurally: a full-image
// dim wash + a bottom gradient to black/85 means the text zone is always dark,
// regardless of the photo. If the image fails to LOAD, the card falls back to
// a below-image layout on the ink panel (no white-on-white possible).

export function HeroCard({
  item,
  saved,
  onToggleSave,
  fill = false,
}: {
  item: FeedArticle;
  saved: boolean;
  onToggleSave: (item: FeedArticle) => void;
  /** Fill the grid cell's height (For You hero beside the rail on lg+). */
  fill?: boolean;
}) {
  const t = useTranslations("learn");
  const locale = useLocale();
  const [imgFailed, setImgFailed] = useState(false);
  const category = categoryOf(item);

  if (!item.image || imgFailed) {
    // Structural fallback: ink panel, headline below the media area.
    return (
      <Link
        href={`/learn/read/${item.id}`}
        onClick={() => emitTourEvent("learn:articleOpened")}
        className={cn(
          "hover-lift group flex flex-col overflow-hidden rounded-[1.5rem] bg-[#2E2A22] ring-1 ring-white/[0.07] transition-[transform,opacity] duration-100 active:scale-[0.99] active:opacity-90",
          fill && "h-full",
        )}
      >
        <div className="relative aspect-[16/9] w-full flex-none bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
        <div className="p-5">
          {category && (
            <span className="mb-2 inline-flex rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#D8D3C4]">
              {category}
            </span>
          )}
          <h2 className="font-display text-xl font-bold leading-snug text-[#F5F1E6] line-clamp-3 sm:text-2xl">
            {item.title}
          </h2>
          <MetaRow item={item} locale={locale} minutesLabel={t("feed.readMinutes", { minutes: item.minutes })} dark />
        </div>
      </Link>
    );
  }

  return (
    <Link
      href={`/learn/read/${item.id}`}
      onClick={() => emitTourEvent("learn:articleOpened")}
      className={cn(
        "hover-lift group relative block overflow-hidden rounded-[1.5rem] bg-[#1C1915] transition-[transform,opacity] duration-100 active:scale-[0.99] active:opacity-90",
        fill ? "h-full min-h-[320px] sm:min-h-[380px]" : "aspect-[16/10] sm:aspect-[16/9]",
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.image}
        alt=""
        aria-hidden
        onError={() => setImgFailed(true)}
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
      />
      {/* Dim wash + bottom gradient: the headline zone is dark on ANY photo. */}
      <div className="absolute inset-0 bg-black/25" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-4/5 bg-gradient-to-t from-black/85 via-black/45 to-transparent" aria-hidden />

      {category && (
        <span className="absolute left-4 top-4 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#2C2C24]">
          {category}
        </span>
      )}
      <BookmarkButton
        dark
        saved={saved}
        onToggle={() => onToggleSave(item)}
        className="absolute right-3.5 top-3.5"
      />

      <div className="absolute inset-x-0 bottom-0 p-5 sm:p-6">
        <h2 className="font-display text-[1.45rem] font-bold leading-tight text-white line-clamp-3 sm:text-[1.8rem] lg:text-[2rem] [text-shadow:0_1px_12px_rgba(0,0,0,0.35)]">
          {item.title}
        </h2>
        <MetaRow
          item={item}
          locale={locale}
          minutesLabel={t("feed.readMinutes", { minutes: item.minutes })}
          overlay
        />
      </div>
    </Link>
  );
}
