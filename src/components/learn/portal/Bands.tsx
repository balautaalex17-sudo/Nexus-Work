"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowUpRight01Icon from "@hugeicons/core-free-icons/ArrowUpRight01Icon";
import type { CategoryGroup, FeedArticle } from "@/lib/teaching/feedTypes";
import { SectionHeader } from "./SectionHeader";

// The bottom "Explore by category" bands.
// - CategoryColumns (For You): the learner's own blended topics, 2 real stories
//   each — grouped from the feed itself, zero extra fetches, no fabricated
//   article counts (honesty rule).
// - SubtopicBand (topic mode): AI-derived subtopic cards; images are REUSED from
//   the current feed's leftover story photos (else a gradient), never fetched.

function cap(s: string): string {
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
}

function MiniRow({ item, minutesLabel }: { item: FeedArticle; minutesLabel: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link
      href={`/learn/read/${item.id}`}
      className="group flex items-center gap-2.5 py-2 transition-opacity active:opacity-80"
    >
      {item.image && !failed && (
        <div className="relative h-11 w-12 flex-none overflow-hidden rounded-lg bg-[#EDE8E1] ring-1 ring-inset ring-black/[0.06]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image}
            alt=""
            aria-hidden
            loading="lazy"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        </div>
      )}
      <div className="min-w-0 flex-1">
        <h4 className="font-display text-[13px] font-bold leading-snug text-[#2C2C24] line-clamp-2 group-hover:text-[#5D7052]">
          {item.title}
        </h4>
        <p className="mt-0.5 truncate text-[11px] font-medium text-[#65645C]">
          {item.source} · {minutesLabel}
        </p>
      </div>
    </Link>
  );
}

/** For You: one column per blended topic, with its 2 stories. */
export function CategoryColumns({
  groups,
  onTopic,
}: {
  groups: CategoryGroup[];
  onTopic: (t: string) => void;
}) {
  const t = useTranslations("learn");
  if (groups.length === 0) return null;
  return (
    <section>
      <SectionHeader title={t("portal.exploreByCategory")} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {groups.map((g) => (
          <div key={g.name} className="rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] p-4 shadow-soft">
            <button
              type="button"
              onClick={() => onTopic(g.name)}
              className="group flex w-full items-center justify-between gap-2 max-lg:min-h-11"
            >
              <span className="font-display text-base font-bold text-[#2C2C24] group-hover:text-[#5D7052]">
                {cap(g.name)}
              </span>
              <HugeiconsIcon icon={ArrowUpRight01Icon}
                size={16} strokeWidth={2}
                aria-hidden
                className="flex-none text-[#6E6A5B] transition-colors group-hover:text-[#5D7052]"
              />
            </button>
            <div className="mt-1 divide-y divide-[#EDE8E1]">
              {g.items.slice(0, 2).map((item) => (
                <MiniRow
                  key={item.id}
                  item={item}
                  minutesLabel={t("feed.readMinutes", { minutes: item.minutes })}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function SubtopicCard({
  name,
  image,
  onClick,
}: {
  name: string;
  image: string | null;
  onClick: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const showImg = Boolean(image) && !failed;
  return (
    <button
      type="button"
      onClick={onClick}
      className="hover-lift group relative h-28 overflow-hidden rounded-[1.25rem] bg-[#2E2A22] text-left transition-[transform,opacity] duration-100 active:scale-[0.98]"
    >
      {showImg ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image!}
            alt=""
            aria-hidden
            loading="lazy"
            onError={() => setFailed(true)}
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
          />
          <div className="absolute inset-0 bg-black/30" aria-hidden />
          <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/80 to-transparent" aria-hidden />
        </>
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#5D7052] via-[#3f5a6e] to-[#183F73]" aria-hidden />
      )}
      <span className="absolute bottom-3 left-4 right-3 font-display text-base font-bold leading-tight text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.4)]">
        {name}
      </span>
    </button>
  );
}

/** Topic mode: subtopic explore cards (name + reused feed image, no counts). */
export function SubtopicBand({
  topic,
  subtopics,
  feed,
  onTopic,
}: {
  topic: string;
  subtopics: string[];
  feed: FeedArticle[];
  onTopic: (t: string) => void;
}) {
  const t = useTranslations("learn");
  if (subtopics.length === 0) return null;
  // Reuse the feed's later story photos as card backgrounds (never fetched).
  const spareImages = feed
    .slice(4)
    .map((f) => f.image)
    .filter((x): x is string => Boolean(x));
  const topicTerm = topic.toLowerCase().split(/\s+/)[0] ?? "";
  return (
    <section>
      <SectionHeader title={t("portal.exploreByCategory")} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {subtopics.map((sub, i) => (
          <SubtopicCard
            key={sub}
            name={sub}
            image={spareImages[i] ?? null}
            onClick={() =>
              onTopic(sub.toLowerCase().includes(topicTerm) && topicTerm ? sub : `${topic} ${sub}`)
            }
          />
        ))}
      </div>
    </section>
  );
}
