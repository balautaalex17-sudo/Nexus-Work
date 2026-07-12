"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import { cn } from "@/lib/utils";
import type { FeedArticle } from "@/lib/teaching/feedTypes";
import { emitTourEvent } from "@/components/tours/tourBus";
import { BookmarkButton } from "./BookmarkButton";

// The portal's story tiles (everything except the hero):
// - StoryCard       — "Top recommendations/stories" card: image top, text below
// - CompactStoryRow — the quick-scan rail row beside the hero
// - ListRow         — a "Latest news" list row (thumb left, bookmark right)
// Headlines never overlay photos here (house legibility rule; the hero is the
// one sanctioned exception).

export function categoryOf(item: FeedArticle): string | null {
  const raw = item.sourceTopic?.trim();
  if (!raw) return null;
  return raw.charAt(0).toUpperCase() + raw.slice(1);
}

export function formatShortDate(iso: string | null | undefined, locale: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(d);
  } catch {
    return null;
  }
}

// Source · date (when known) · read time. `overlay` = white-on-photo (hero);
// `dark` = ink panel; default = cream surfaces.
export function MetaRow({
  item,
  locale,
  minutesLabel,
  dark = false,
  overlay = false,
  small = false,
  className,
}: {
  item: FeedArticle;
  locale: string;
  minutesLabel: string;
  dark?: boolean;
  overlay?: boolean;
  small?: boolean;
  className?: string;
}) {
  const date = formatShortDate(item.publishedAt, locale);
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 font-medium",
        small ? "mt-1.5 text-xs" : "mt-2.5 text-[13px]",
        overlay ? "text-white/85" : dark ? "text-[#A8A395]" : "text-[#65645C]",
        className,
      )}
    >
      <span className="truncate">{item.source}</span>
      {date && (
        <>
          <span aria-hidden>·</span>
          <span className="whitespace-nowrap">{date}</span>
        </>
      )}
      <span aria-hidden>·</span>
      <HugeiconsIcon icon={Clock01Icon} size={small ? 11 : 13} strokeWidth={2} aria-hidden className="flex-none" />
      <span className="whitespace-nowrap">{minutesLabel}</span>
    </div>
  );
}

function Thumb({
  item,
  className,
  sizes,
}: {
  item: FeedArticle;
  className: string;
  sizes?: string;
}) {
  const [failed, setFailed] = useState(false);
  if (!item.image || failed) return null;
  return (
    <div className={cn("relative flex-none overflow-hidden bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.image}
        alt=""
        aria-hidden
        loading="lazy"
        sizes={sizes}
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
      />
    </div>
  );
}

/** "Top recommendations" card: image on top, headline on its own cream panel. */
export function StoryCard({ item }: { item: FeedArticle }) {
  const t = useTranslations("learn");
  const locale = useLocale();
  const [imgFailed, setImgFailed] = useState(false);
  const category = categoryOf(item);
  const showImg = Boolean(item.image) && !imgFailed;

  return (
    <Link
      href={`/learn/read/${item.id}`}
      onClick={() => emitTourEvent("learn:articleOpened")}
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
        {category && (
          <p className="mb-1 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">{category}</p>
        )}
        <h2 className="font-display text-[1.05rem] font-bold leading-snug text-[#2C2C24] line-clamp-3">
          {item.title}
        </h2>
        <MetaRow item={item} locale={locale} minutesLabel={t("feed.readMinutes", { minutes: item.minutes })} small />
      </div>
    </Link>
  );
}

/** Quick-scan rail row beside the hero (For You band). */
export function CompactStoryRow({ item }: { item: FeedArticle }) {
  const t = useTranslations("learn");
  const locale = useLocale();
  const category = categoryOf(item);

  return (
    <Link
      href={`/learn/read/${item.id}`}
      onClick={() => emitTourEvent("learn:articleOpened")}
      className="hover-lift group flex flex-1 items-center gap-3 rounded-[1.25rem] bg-[#FEFEFA] p-3.5 shadow-soft transition-[transform,opacity] duration-100 active:scale-[0.98] active:opacity-90"
    >
      <div className="min-w-0 flex-1">
        {category && (
          <p className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">{category}</p>
        )}
        <h2 className="font-display text-[15px] font-bold leading-snug text-[#2C2C24] line-clamp-3">{item.title}</h2>
        <MetaRow item={item} locale={locale} minutesLabel={t("feed.readMinutes", { minutes: item.minutes })} small />
      </div>
      <Thumb item={item} className="h-[72px] w-[96px] rounded-xl" />
    </Link>
  );
}

/** One "Latest news" row inside the bordered list container. */
export function ListRow({
  item,
  saved,
  onToggleSave,
}: {
  item: FeedArticle;
  saved: boolean;
  onToggleSave: (item: FeedArticle) => void;
}) {
  const t = useTranslations("learn");
  const locale = useLocale();
  const category = categoryOf(item);

  return (
    <Link
      href={`/learn/read/${item.id}`}
      onClick={() => emitTourEvent("learn:articleOpened")}
      className="group flex items-center gap-3.5 px-4 py-3.5 transition-colors hover:bg-[#FBFAF4] active:bg-[#F5F1E6]"
    >
      <Thumb item={item} className="h-[64px] w-[88px] rounded-xl" />
      <div className="min-w-0 flex-1">
        {category && (
          <p className="mb-0.5 text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#5D7052]">{category}</p>
        )}
        <h2 className="font-display text-[15px] font-bold leading-snug text-[#2C2C24] line-clamp-2">{item.title}</h2>
        <MetaRow item={item} locale={locale} minutesLabel={t("feed.readMinutes", { minutes: item.minutes })} small />
      </div>
      <BookmarkButton saved={saved} onToggle={() => onToggleSave(item)} />
    </Link>
  );
}
