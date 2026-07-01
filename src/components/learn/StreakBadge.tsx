"use client";

import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

// The streak as a GROWING BOTANICAL MOTIF in moss green, never a flame (KTD3).
// The stem always fills the box so the plant reads as a healthy sprig at any
// streak; more leaves + a bloom appear as it grows. The NUMBER carries the exact
// count. At-risk adds a soft terracotta breathing halo (loss-aversion).

interface StreakBadgeProps {
  streak: number;
  atRisk?: boolean;
  freezeTokens?: number;
  className?: string;
}

const LEAVES: { y: number; side: -1 | 1 }[] = [
  { y: 33, side: -1 },
  { y: 26, side: 1 },
  { y: 19, side: -1 },
];

export function StreakBadge({ streak, atRisk = false, freezeTokens = 0, className }: StreakBadgeProps) {
  const t = useTranslations("learn");
  const extra = streak >= 7; // a 4th leaf
  const bloom = streak >= 14; // a bloom crowns the top

  return (
    <div
      className={cn(
        "inline-flex items-center gap-3 rounded-[1.5rem] border px-4 py-2.5",
        atRisk ? "streak-at-risk border-[#C18C5D]/50 bg-[#C18C5D]/10" : "border-[#DED8CF]/70 bg-[#FEFEFA]",
        className,
      )}
    >
      <svg width={34} height={42} viewBox="0 0 40 44" aria-hidden className="flex-none">
        <path d="M20 43 C 18 34, 22 25, 20 9" stroke="#5D7052" strokeWidth={2.4} strokeLinecap="round" fill="none" />
        {LEAVES.map((l, i) => (
          <g key={i} transform={`translate(20 ${l.y}) rotate(${l.side * -36})`}>
            <ellipse cx={l.side * 6.5} cy={0} rx={6.2} ry={2.9} fill={i % 2 === 0 ? "#5D7052" : "#7E9466"} />
          </g>
        ))}
        {extra && (
          <g transform="translate(20 13) rotate(40)" className="leaf-grow">
            <ellipse cx={6.5} cy={0} rx={6} ry={2.8} fill="#7E9466" />
          </g>
        )}
        {bloom ? (
          <g transform="translate(20 8)" className="bloom-pop">
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx={0} cy={-4} rx={2.6} ry={4.4} fill="#C18C5D" transform={`rotate(${a})`} />
            ))}
            <circle cx={0} cy={0} r={2.6} fill="#F0EBE5" />
          </g>
        ) : (
          <circle cx={20} cy={9} r={2.4} fill="#7E9466" />
        )}
      </svg>

      <div className="leading-tight">
        <p className="font-display text-2xl font-bold text-[#2C2C24]">
          {streak}
          <span className="ml-1 text-sm font-semibold text-[#78786C]">
            {t("streak.dayUnit", { count: streak })}
          </span>
        </p>
        {atRisk ? (
          <p className="text-xs font-bold text-[#A85448]">{t("streak.saveBeforeMidnight")}</p>
        ) : (
          <p className="text-xs font-semibold text-[#78786C]">
            {t("streak.label")}
            {freezeTokens > 0 ? ` · ${t("streak.freeze", { count: freezeTokens })}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
