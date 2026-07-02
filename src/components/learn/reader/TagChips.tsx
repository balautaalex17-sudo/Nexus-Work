"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";

export function TagChips({ tags }: { tags: string[] }) {
  const t = useTranslations("learn");
  if (tags.length === 0) return null;

  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-5 shadow-soft">
      <p className="font-display text-lg font-bold text-[#2C2C24]">{t("reader.relevantTopics")}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        {tags.map((tag) => (
          <Link
            key={tag}
            href={`/learn?topic=${encodeURIComponent(tag)}`}
            className="rounded-full border border-[#DED8CF] bg-[#fdfcf8] px-3 py-1.5 text-xs font-semibold text-[#45403A] transition-colors hover:border-[#5D7052]/40 hover:text-[#5D7052] active:scale-[0.98]"
          >
            #{tag}
          </Link>
        ))}
      </div>
    </div>
  );
}
