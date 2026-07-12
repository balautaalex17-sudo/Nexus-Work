"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import BarChartIcon from "@hugeicons/core-free-icons/BarChartIcon";
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon";
import Target01Icon from "@hugeicons/core-free-icons/Target01Icon";

// One icon per row, cycling through a small set purely for visual rhythm — no
// meaning is attached to which icon lands on which point.
const ICONS = [SparklesIcon, Target01Icon, BarChartIcon];

export function InBriefCard({ keyPoints }: { keyPoints: string[] }) {
  const t = useTranslations("learn");
  if (keyPoints.length === 0) return null;

  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-5 shadow-soft">
      <p className="font-display text-lg font-bold text-[#2C2C24]">{t("reader.inBrief")}</p>
      <ul className="mt-3 space-y-3">
        {keyPoints.map((point, i) => {
          const icon = ICONS[i % ICONS.length];
          return (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5D7052]/12 text-[#5D7052]">
                <HugeiconsIcon icon={icon} size={13} strokeWidth={2} aria-hidden />
              </span>
              <span className="text-sm leading-relaxed text-[#45403A]">{point}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
