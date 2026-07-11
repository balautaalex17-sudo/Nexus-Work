"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { FeedArticle, SavedArticle } from "@/lib/teaching/feedTypes";
import { MetaRow } from "./StoryTiles";

// The portal's right-rail cards: "Most read" (numbered 01-05, honest opens-
// backed ranking padded from the feed while tracking is young), "Trending now"
// (entity chips from the actual headlines), and "Saved stories" (the learner's
// bookmarks). Each hides itself rather than rendering an empty shell.

function SideThumb({ image, size }: { image: string | null; size: string }) {
  const [failed, setFailed] = useState(false);
  if (!image || failed) return null;
  return (
    <div className={`relative flex-none overflow-hidden rounded-lg bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06] ${size}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt=""
        aria-hidden
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

function SideCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-5 shadow-soft">
      <p className="font-display text-lg font-bold text-[#2C2C24]">{title}</p>
      {children}
    </div>
  );
}

export function MostReadCard({ items }: { items: FeedArticle[] }) {
  const t = useTranslations("learn");
  const locale = useLocale();
  if (items.length === 0) return null;
  return (
    <SideCard title={t("portal.mostRead")}>
      <div className="mt-2 divide-y divide-[#EDE8E1]">
        {items.slice(0, 5).map((item, i) => (
          <Link
            key={item.id}
            href={`/learn/read/${item.id}`}
            className="group flex items-start gap-3 py-3 transition-opacity active:opacity-80"
          >
            <span className="w-7 flex-none pt-0.5 font-display text-lg font-bold text-[#6E6A5B]">
              {String(i + 1).padStart(2, "0")}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-sm font-bold leading-snug text-[#2C2C24] line-clamp-2 group-hover:text-[#5D7052]">
                {item.title}
              </h3>
              <MetaRow
                item={item}
                locale={locale}
                minutesLabel={t("feed.readMinutes", { minutes: item.minutes })}
                small
                className="!mt-1"
              />
            </div>
            <SideThumb image={item.image} size="h-12 w-14" />
          </Link>
        ))}
      </div>
    </SideCard>
  );
}

export function TrendingCard({ tags, onTag }: { tags: string[]; onTag: (t: string) => void }) {
  const t = useTranslations("learn");
  if (tags.length === 0) return null;
  return (
    <SideCard title={t("portal.trendingNow")}>
      <div className="mt-3 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onTag(tag)}
            className="rounded-full border border-[#DED8CF] bg-[#FBFAF4] px-3 py-1.5 max-lg:px-4 max-lg:py-2.5 text-[13px] font-semibold text-[#45403A] transition-colors hover:border-[#5D7052]/50 hover:text-[#5D7052] active:scale-[0.97]"
          >
            <span className="mr-0.5 text-[#5D7052]" aria-hidden>
              #
            </span>
            {tag}
          </button>
        ))}
      </div>
    </SideCard>
  );
}

export function SavedCard({ items }: { items: SavedArticle[] }) {
  const t = useTranslations("learn");
  if (items.length === 0) return null;
  const shown = items.slice(0, 5);
  const overflow = items.length - shown.length;
  return (
    <SideCard title={t("portal.savedStories")}>
      <div className="mt-1 divide-y divide-[#EDE8E1]">
        {shown.map((a) => (
          <Link
            key={a.id}
            href={`/learn/read/${a.id}`}
            className="group flex items-center gap-3 py-3 transition-opacity active:opacity-80"
          >
            <div className="min-w-0 flex-1">
              <h3 className="font-display text-sm font-bold leading-snug text-[#2C2C24] line-clamp-2 group-hover:text-[#5D7052]">
                {a.title}
              </h3>
              <p className="mt-0.5 truncate text-xs font-medium text-[#65645C]">{a.source}</p>
            </div>
            <SideThumb image={a.image} size="h-11 w-12" />
          </Link>
        ))}
      </div>
      {overflow > 0 && (
        <p className="mt-2 text-xs font-semibold text-[#6E6A5B]">{t("portal.moreCount", { count: overflow })}</p>
      )}
    </SideCard>
  );
}
