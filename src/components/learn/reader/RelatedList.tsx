"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import type { FeedArticle } from "@/lib/teaching/feedTypes";

export function RelatedList({ topic, articles }: { topic: string; articles: FeedArticle[] }) {
  const t = useTranslations("learn");
  if (articles.length === 0) return null;

  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-5 shadow-soft">
      <p className="font-display text-lg font-bold text-[#2C2C24]">{t("reader.moreAbout", { topic })}</p>
      <div className="mt-3 space-y-3">
        {articles.slice(0, 3).map((a) => (
          <Link
            key={a.id}
            href={`/learn/read/${a.id}`}
            className="group flex items-start gap-3 rounded-xl p-1.5 -m-1.5 transition-colors hover:bg-[#5D7052]/6 active:scale-[0.99]"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[10px] font-bold uppercase tracking-[0.1em] text-[#6E6A5B]">
                {a.sourceTopic ?? topic}
              </span>
              <span className="mt-0.5 line-clamp-2 block font-display text-sm font-bold leading-snug text-[#2C2C24] group-hover:text-[#5D7052]">
                {a.title}
              </span>
              <span className="mt-1 block text-xs text-[#676256]">
                {a.source} · {t("feed.readMinutes", { minutes: a.minutes })}
              </span>
            </span>
            {a.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={a.image}
                alt=""
                aria-hidden
                className="h-16 w-16 shrink-0 rounded-xl object-cover ring-1 ring-inset ring-black/[0.06]"
              />
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
