"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock } from "@phosphor-icons/react/dist/ssr";
import { cn } from "@/lib/utils";
import type { FeedItem } from "@/lib/teaching/stub";

// One explore tile. Image cards open the article; tinted "trending" tiles are
// soft CTAs (bento background diversity — not every cell is an image). A gradient
// scrim keeps the headline legible over any photo, with an SVG-gradient fallback
// if the generated image is missing.

const TINT = {
  moss: "bg-[#5D7052]",
  clay: "bg-[#C18C5D]",
  navy: "bg-[#183F73]",
};

export function NewsCard({ item }: { item: FeedItem }) {
  const [imgFailed, setImgFailed] = useState(false);

  if (item.tint) {
    return (
      <Link
        href="/learn"
        className={cn(
          "hover-lift group relative flex h-full flex-col justify-end overflow-hidden rounded-[1.5rem] p-4 text-white",
          TINT[item.tint],
          item.tall && "row-span-2",
        )}
      >
        <ArrowUpRight size={20} weight="bold" className="absolute right-3 top-3 opacity-70" aria-hidden />
        <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">{item.source}</p>
        <p className="font-display text-lg font-bold leading-tight">{item.title}</p>
      </Link>
    );
  }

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
