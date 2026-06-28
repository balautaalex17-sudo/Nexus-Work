"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock } from "@phosphor-icons/react/dist/ssr";
import type { FeedArticle } from "@/lib/teaching/feedTypes";

// One explore tile — a real AI-leveled news story. A consistent portrait aspect
// keeps the grid even and native; a strong bottom scrim keeps the headline
// legible over ANY photo (busy, light, or a publisher's own baked-in text); a
// gradient fallback covers a missing/failed image. The CEFR level is shown once
// in the feed header (it's the same for every card), not per tile.

export function NewsCard({ item }: { item: FeedArticle }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = item.image && !imgFailed;

  return (
    <Link
      href={`/learn/read/${item.id}`}
      className="hover-lift group relative block aspect-[4/5] overflow-hidden rounded-[1.25rem] bg-[#23231f]"
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.image!}
          alt=""
          aria-hidden
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
      )}

      {/* Legibility scrim — strong at the bottom where the text sits, fading up.
          Covers most of the tile so a long headline stays readable on light or
          text-heavy photos. */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/5" />

      <div className="absolute inset-x-0 bottom-0 p-3 text-white">
        <h3 className="font-display text-[0.98rem] font-bold leading-snug line-clamp-3 [text-shadow:0_1px_10px_rgba(0,0,0,0.65)]">
          {item.title}
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-white/80">
          <span className="truncate">{item.source}</span>
          <span aria-hidden>·</span>
          <Clock size={11} weight="bold" aria-hidden className="shrink-0" />
          <span className="whitespace-nowrap">{item.minutes} min</span>
        </p>
      </div>
    </Link>
  );
}
