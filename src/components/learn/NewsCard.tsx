"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock } from "@phosphor-icons/react/dist/ssr";
import type { FeedArticle } from "@/lib/teaching/feedTypes";

// One explore card — Google-Discover style: a full-width image on top, then the
// headline on its OWN solid panel below (never overlaid on the photo, so it's
// always legible regardless of the picture). Single column, big tap target —
// mobile-native, not a shrunk desktop grid. CEFR level shows once in the header.

export function NewsCard({ item }: { item: FeedArticle }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = item.image && !imgFailed;
  const initial = (item.source || "N").trim().charAt(0).toUpperCase();

  return (
    <Link
      href={`/learn/read/${item.id}`}
      className="hover-lift group block overflow-hidden rounded-[1.5rem] bg-[#1d1d1a]"
    >
      <div className="relative aspect-[16/10] w-full bg-[#23231f]">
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
        <h3 className="font-display text-[1.18rem] font-bold leading-snug text-white line-clamp-3">
          {item.title}
        </h3>
        <div className="mt-3 flex items-center gap-2 text-[13px] font-medium text-white/65">
          <span className="flex h-6 w-6 flex-none items-center justify-center rounded-full bg-white/12 text-[11px] font-bold text-white/90">
            {initial}
          </span>
          <span className="truncate">{item.source}</span>
          <span aria-hidden>·</span>
          <Clock size={13} weight="bold" aria-hidden className="flex-none" />
          <span className="whitespace-nowrap">{item.minutes} min</span>
        </div>
      </div>
    </Link>
  );
}
