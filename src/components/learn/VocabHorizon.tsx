"use client";

import { useTranslations } from "next-intl";
import { Ring } from "./Ring";
import { CountUp } from "@/components/landing/CountUp";

// The eRVS "Vocabulary Horizon" — the climbing hero number (words you can
// understand). Shown as a real count once calibrated; "~N · calibrating" before
// the graph has enough data (the honest-metrics guardrail: never present an
// uncalibrated eRVS as a hard number).

export function VocabHorizon({ words, calibrating }: { words: number; calibrating: boolean }) {
  const t = useTranslations("learn");
  const value = Math.min(1, words / 3000); // visual fill toward a B2-ish ceiling

  return (
    <Ring value={value} size={140} stroke={12} gradientId="vocab-ring" from="#C18C5D" to="#5D7052">
      {calibrating ? (
        <div>
          <p className="font-display text-2xl font-bold leading-none text-[#2C2C24]">~{words}</p>
          <p className="mt-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#A6A192]">
            {t("vocabHorizon.calibrating")}
          </p>
        </div>
      ) : (
        <div>
          <p className="font-display text-3xl font-bold leading-none text-[#2C2C24]">
            <CountUp value={words} />
          </p>
          <p className="eyebrow mt-1 !text-[10px]">{t("vocabHorizon.wordsYouKnow")}</p>
        </div>
      )}
    </Ring>
  );
}
