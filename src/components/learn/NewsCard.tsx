"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Clock } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { FeedArticle } from "@/lib/teaching/feedTypes";

// One explore card — light/cream so it blends with the app (not a dark widget).
// Google-Discover structure: full-width image on top, then the headline on the
// card's own surface BELOW the image (never overlaid, always legible). An inset
// ring bounds white-background logo images so they don't vanish into the cream.
// Single column, big tap target with an :active press state (.hover-lift is
// pointer-gated, so it gives no touch feedback). CEFR level shows once in the
// feed header. `hero` makes the top story bigger (taller image + larger headline).
// `reason` is the optional "why you're seeing this" chip (For-you feed only).

export function NewsCard({ item, hero = false }: { item: FeedArticle; hero?: boolean }) {
  const t = useTranslations("learn");
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = item.image && !imgFailed;
  const initial = (item.source || "N").trim().charAt(0).toUpperCase();

  return (
    <Link
      href={`/learn/read/${item.id}`}
      className="hover-lift group block overflow-hidden rounded-[1.25rem] border-0 bg-[#FEFEFA] shadow-soft transition-[transform,opacity] duration-100 active:scale-[0.98] active:opacity-90 sm:border sm:border-[#DED8CF]"
    >
      <div
        className={cn(
          "relative w-full bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]",
          // `hero` enlarges the lead/every-4th story on the mobile stack; on the
          // multi-column grid (md+) all cards are uniform, so it normalizes back.
          hero ? "aspect-[4/3] md:aspect-[16/10]" : "aspect-[16/10]",
        )}
      >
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
        <h3
          className={cn(
            "font-display font-bold leading-snug text-[#2C2C24] line-clamp-3",
            hero ? "text-2xl md:text-[1.15rem]" : "text-[1.15rem]",
          )}
        >
          {item.title}
        </h3>
        <div className="mt-3 flex items-center gap-2 text-[13px] font-medium text-[#65645C]">
          <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-[#5D7052]/12 text-[11px] font-bold text-[#5D7052]">
            {initial}
          </span>
          <span className="truncate">{item.source}</span>
          <span aria-hidden>·</span>
          <Clock size={13} weight="bold" aria-hidden className="flex-none" />
          <span className="whitespace-nowrap">{t("feed.readMinutes", { minutes: item.minutes })}</span>
        </div>
      </div>
    </Link>
  );
}
