import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { cn } from "@/lib/utils";
import type { WeekActivity } from "@/lib/study/homeSignals";

// A calm "this week" attendance strip (Mon–Sun): a filled moss cell with a check
// for each day with at least one attempt, an outline otherwise, today ringed.
// Pure attendance, weekly framing (recoverable) — NOT a streak, no flame, no
// guilt. The 28-day grid is deliberately out (it belongs on Diagnostics).

export async function ConsistencyStrip({ week }: { week: WeekActivity }) {
  const t = await getTranslations("dashboard.home");
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
      <p className="eyebrow">{t("thisWeek")}</p>
      <div className="flex items-center gap-1.5">
        {week.days.map((d, i) => (
          <div
            key={i}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-lg border transition-colors",
              d.active
                ? "border-[#5D7052] bg-[#5D7052] text-white"
                : d.isFuture
                  ? "border-[#E6DCCD] bg-transparent"
                  : "border-[#DED8CF] bg-transparent",
              d.isToday && !d.active && "ring-2 ring-[#5D7052]/40",
            )}
          >
            {d.active ? <HugeiconsIcon icon={Tick01Icon} size={14} strokeWidth={2} /> : null}
          </div>
        ))}
      </div>
      <p className="text-xs font-semibold text-[#6E6A5B]">{t("daysThisWeek", { count: week.activeCount })}</p>
    </div>
  );
}
