"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import type { FeedArticle } from "@/lib/teaching/feedTypes";

export function PrevNextNav({ prev, next }: { prev: FeedArticle | null; next: FeedArticle | null }) {
  const t = useTranslations("learn");
  if (!prev && !next) return null;

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {prev ? (
        <Link
          href={`/learn/read/${prev.id}`}
          className="group rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] p-4 transition-colors hover:border-[#5D7052]/30 active:scale-[0.99]"
        >
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6E6A5B]">
            <HugeiconsIcon icon={ArrowLeft01Icon} size={11} strokeWidth={2} aria-hidden />
            {t("reader.prevArticle")}
          </span>
          <span className="mt-1.5 line-clamp-2 block font-display text-sm font-bold leading-snug text-[#2C2C24] group-hover:text-[#5D7052]">
            {prev.title}
          </span>
        </Link>
      ) : (
        <span aria-hidden className="hidden sm:block" />
      )}
      {next ? (
        <Link
          href={`/learn/read/${next.id}`}
          className="group rounded-[1.25rem] border border-[#DED8CF] bg-[#FEFEFA] p-4 text-right transition-colors hover:border-[#5D7052]/30 active:scale-[0.99]"
        >
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.1em] text-[#6E6A5B]">
            {t("reader.nextArticle")}
            <HugeiconsIcon icon={ArrowRight01Icon} size={11} strokeWidth={2} aria-hidden />
          </span>
          <span className="mt-1.5 line-clamp-2 block font-display text-sm font-bold leading-snug text-[#2C2C24] group-hover:text-[#5D7052]">
            {next.title}
          </span>
        </Link>
      ) : null}
    </div>
  );
}
