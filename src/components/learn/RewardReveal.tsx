"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import Plant03Icon from "@hugeicons/core-free-icons/Plant03Icon";
import SparklesIcon from "@hugeicons/core-free-icons/SparklesIcon";
import { CountUp } from "@/components/landing/CountUp";
import { StreakBadge } from "./StreakBadge";
import { MilestoneMoment } from "./MilestoneMoment";

// The post-session reward reveal — the Variable Reward beat. The numbers are
// REAL (words learned, words known, streak); only the praise wording varies
// (KTD6: variable envelope, honest data). Stats rise in a cascade; a milestone
// fires its one-time bloom above.

interface RewardRevealProps {
  wordsLearned: number;
  wordsKnownAfter: number;
  streakAfter: number;
  praise: string[];
  milestone?: string | null;
  onContinue?: () => void;
}

export function RewardReveal({
  wordsLearned,
  wordsKnownAfter,
  streakAfter,
  praise,
  milestone,
  onContinue,
}: RewardRevealProps) {
  const t = useTranslations("learn.reward");
  // Pick the praise line after mount so the "variable" choice never causes an
  // SSR/hydration mismatch.
  const [line, setLine] = useState(praise[0] ?? "");
  useEffect(() => {
    setLine(praise[Math.floor(Math.random() * praise.length)] ?? praise[0] ?? "");
  }, [praise]);

  return (
    <div className="mx-auto max-w-lg text-center">
      <div className="reward-pop">
        <p className="eyebrow !text-[#8F5E35]">{t("sessionComplete")}</p>
        <h2 className="font-display text-3xl font-bold text-[#2C2C24]">{t("niceWork")}</h2>
      </div>

      {milestone ? (
        <MilestoneMoment label={milestone} className="reward-pop mt-5" style={{ "--reveal-delay": "0.1s" } as CSSProperties} />
      ) : null}

      <div
        className="reward-pop mt-6 grid grid-cols-3 items-end gap-3"
        style={{ "--reveal-delay": "0.2s" } as CSSProperties}
      >
        <Stat
          icon={<HugeiconsIcon icon={SparklesIcon} size={20} strokeWidth={2.25} className="text-[#8F5E35]" />}
          value={`+${wordsLearned}`}
          label={t("wordsLearned", { count: wordsLearned })}
        />
        <Stat
          icon={<HugeiconsIcon icon={Plant03Icon} size={20} strokeWidth={2.25} className="text-[#5D7052]" />}
          value={<CountUp value={wordsKnownAfter} />}
          label={t("wordsYouKnow", { count: wordsKnownAfter })}
        />
        <div className="flex flex-col items-center gap-1.5">
          <StreakBadge streak={streakAfter} />
        </div>
      </div>

      <p
        className="reward-pop lede mx-auto mt-6 !text-base text-[#45403A]"
        style={{ "--reveal-delay": "0.35s" } as CSSProperties}
      >
        {line}
      </p>

      <button
        type="button"
        onClick={onContinue}
        className="reward-pop submit-btn mt-7"
        style={{ "--reveal-delay": "0.5s" } as CSSProperties}
      >
        {t("keepGoing")}
        <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} aria-hidden />
      </button>
    </div>
  );
}

function Stat({ icon, value, label }: { icon: React.ReactNode; value: React.ReactNode; label: string }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-[1.25rem] border border-[#DED8CF]/60 bg-[#FEFEFA] px-2 py-4">
      {icon}
      <span className="font-display text-2xl font-bold leading-none text-[#2C2C24]">{value}</span>
      <span className="text-[11px] font-semibold text-[#676256]">{label}</span>
    </div>
  );
}
