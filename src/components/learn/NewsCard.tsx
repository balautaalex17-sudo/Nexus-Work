"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock } from "@phosphor-icons/react/dist/ssr";
import type { FeedArticle } from "@/lib/teaching/feedTypes";

// One explore tile in a Pinterest-style masonry: the tile's HEIGHT follows its
// own image's natural aspect (bounded 150–440px), so the shape fits the photo
// instead of cropping every image to one box. A strong bottom scrim keeps the
// white headline legible over any photo; a portrait gradient covers a missing
// image. CEFR level is shown once in the feed header, not per tile.

export function NewsCard({ item }: { item: FeedArticle }) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImg = item.image && !imgFailed;

  return (
    <Link
      href={`/learn/read/${item.id}`}
      className="hover-lift group relative mb-3 block break-inside-avoid overflow-hidden rounded-[1.25rem] bg-[#23231f]"
    >
      {showImg ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.image!}
          alt=""
          aria-hidden
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="block h-auto max-h-[440px] min-h-[150px] w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
        />
      ) : (
        <div className="aspect-[4/5] w-full bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
      )}

      {/* Strong bottom scrim so the white headline stays legible over any photo. */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/55 to-transparent" />

      <div className="absolute inset-x-0 bottom-0 p-3 text-white">
        <h3 className="font-display text-[0.98rem] font-bold leading-snug text-white line-clamp-3 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
          {item.title}
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-white/85">
          <span className="truncate">{item.source}</span>
          <span aria-hidden>·</span>
          <Clock size={11} weight="bold" aria-hidden className="shrink-0" />
          <span className="whitespace-nowrap">{item.minutes} min</span>
        </p>
      </div>
    </Link>
  );
}
