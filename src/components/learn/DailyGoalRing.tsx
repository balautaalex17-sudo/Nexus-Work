"use client";

import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { Ring } from "./Ring";

// The daily-goal ring fills toward today's goal. Small, calm, on-brand — the
// "did I show up today" pressure without a number-go-up casino feel.

export function DailyGoalRing({ done, target }: { done: number; target: number }) {
  const t = useTranslations("learn");
  const value = target > 0 ? done / target : 0;
  const complete = done >= target && target > 0;

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <Ring value={value} size={76} stroke={8} gradientId="goal-ring" from="#5D7052" to="#7E9466">
        {complete ? (
          <HugeiconsIcon icon={Tick01Icon} size={26} strokeWidth={2} className="text-[#5D7052]" />
        ) : (
          <span className="font-display text-lg font-bold text-[#2C2C24]">
            {done}
            <span className="text-[#6E6A5B]">/{target}</span>
          </span>
        )}
      </Ring>
      <span className="text-[11px] font-bold uppercase tracking-wider text-[#6E6A5B]">
        {complete ? t("goal.done") : t("goal.today")}
      </span>
    </div>
  );
}
