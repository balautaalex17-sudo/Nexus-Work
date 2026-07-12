"use client";

import { useLocale, useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Bookmark01Icon from "@hugeicons/core-free-icons/Bookmark01Icon";
import Clock01Icon from "@hugeicons/core-free-icons/Clock01Icon";
import { cn } from "@/lib/utils";

export function BylineRow({
  source,
  publishedAt,
  minutes,
  saved,
  onToggleSave,
}: {
  source: string;
  publishedAt: string | null;
  minutes: number;
  saved: boolean;
  onToggleSave: () => void;
}) {
  const t = useTranslations("learn");
  const locale = useLocale();
  const initial = source.trim().charAt(0).toUpperCase() || "N";

  let dateLabel: string | null = null;
  if (publishedAt) {
    const d = new Date(publishedAt);
    if (!Number.isNaN(d.getTime())) {
      dateLabel = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(d);
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2 text-sm text-[#65645C]">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#5D7052]/12 text-sm font-bold text-[#5D7052]">
          {initial}
        </span>
        <span className="font-bold text-[#2C2C24]">{source}</span>
        {dateLabel && (
          <>
            <span aria-hidden>·</span>
            <span>{dateLabel}</span>
          </>
        )}
        <span aria-hidden>·</span>
        <span className="inline-flex items-center gap-1">
          <HugeiconsIcon icon={Clock01Icon} size={12} strokeWidth={2} aria-hidden />
          {t("reader.minRead", { count: minutes })}
        </span>
      </div>

      <button
        type="button"
        onClick={onToggleSave}
        aria-pressed={saved}
        aria-label={saved ? t("reader.savedArticleState") : t("reader.saveArticle")}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs font-bold transition-colors active:scale-[0.98]",
          saved
            ? "border-[#5D7052]/30 bg-[#5D7052]/10 text-[#5D7052]"
            : "border-[#DED8CF] bg-[#FEFEFA] text-[#45403A] hover:border-[#5D7052]/40 hover:text-[#5D7052]",
        )}
      >
        <HugeiconsIcon icon={Bookmark01Icon} size={14} strokeWidth={saved ? 2.25 : 1.5} aria-hidden />
        {saved ? t("reader.savedArticleState") : t("reader.saveArticle")}
      </button>
    </div>
  );
}
