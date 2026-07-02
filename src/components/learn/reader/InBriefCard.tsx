"use client";

import { useTranslations } from "next-intl";
import { ChartBar, Sparkle, Target } from "@phosphor-icons/react/dist/ssr";

// One icon per row, cycling through a small set purely for visual rhythm — no
// meaning is attached to which icon lands on which point.
const ICONS = [Sparkle, Target, ChartBar];

export function InBriefCard({ keyPoints }: { keyPoints: string[] }) {
  const t = useTranslations("learn");
  if (keyPoints.length === 0) return null;

  return (
    <div className="rounded-[1.5rem] border border-[#DED8CF] bg-[#FEFEFA] p-5 shadow-soft">
      <p className="font-display text-lg font-bold text-[#2C2C24]">{t("reader.inBrief")}</p>
      <ul className="mt-3 space-y-3">
        {keyPoints.map((point, i) => {
          const Icon = ICONS[i % ICONS.length];
          return (
            <li key={i} className="flex items-start gap-2.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#5D7052]/12 text-[#5D7052]">
                <Icon size={13} weight="bold" aria-hidden />
              </span>
              <span className="text-sm leading-relaxed text-[#45403A]">{point}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
