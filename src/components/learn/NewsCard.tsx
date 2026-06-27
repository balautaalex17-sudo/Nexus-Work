"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { FeedArticle } from "@/lib/teaching/feedTypes";

// One explore tile — a real AI-leveled news story. A gradient scrim keeps the
// headline legible over any photo; a gradient fallback covers a missing/failed
// image (news images are proxied to our CDN, so they're CSP-safe).

export function NewsCard({ item }: { item: FeedArticle }) {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <Link
      href={`/learn/read/${item.id}`}
      className={cn(
        "hover-lift group relative block h-full overflow-hidden rounded-[1.5rem] bg-[#E6DCCD]",
        item.tall && "row-span-2",
      )}
    >
      {item.image && !imgFailed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.image}
          alt=""
          aria-hidden
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" />
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />

      <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-[#2C2C24]">
        {item.level}
      </span>

      <div className="absolute inset-x-0 bottom-0 p-3.5 text-white">
        <p className="font-display text-[1.05rem] font-bold leading-tight [text-shadow:0_1px_8px_rgba(0,0,0,0.4)]">
          {item.title}
        </p>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-white/85">
          <span className="truncate">{item.source}</span>
          <span aria-hidden>·</span>
          <Clock size={12} weight="bold" aria-hidden />
          <span className="whitespace-nowrap">{item.minutes} min</span>
        </p>
      </div>
    </Link>
  );
}
