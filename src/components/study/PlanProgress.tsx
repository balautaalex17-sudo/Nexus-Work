import { HugeiconsIcon } from "@hugeicons/react";
import FlameIcon from "@hugeicons/core-free-icons/FlameIcon";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import type { PlanProgressSummary } from "@/lib/study/planTypes";

// Honest progress against the commitment: adherence, an activity streak, this
// week's sessions vs target, and a gentle directional verdict. No alarming red —
// "behind" reads as an encouraging amber nudge (R4/KTD5).

const VERDICT_STYLE: Record<NonNullable<PlanProgressSummary["verdict"]>, string> = {
  ahead: "bg-[#5D7052]/12 text-[#3f5a4a]",
  "on-track": "bg-[#183F73]/10 text-[#183F73]",
  behind: "bg-[#8F5E35]/15 text-[#9A6A3D]",
};

export async function PlanProgress({ data }: { data: PlanProgressSummary }) {
  const t = await getTranslations("dashboard.plan");
  const pct = Math.min(100, Math.round((data.weekSessionsDone / Math.max(1, data.weekTarget)) * 100));

  return (
    <Card shapeIndex={4} className="p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {data.streakDays > 0 ? (
            <HugeiconsIcon icon={FlameIcon} size={20} strokeWidth={2.25} className="text-[#8F5E35]" aria-hidden />
          ) : null}
          <span className="font-display text-2xl font-bold text-[#2C2C24]">
            {t("streakValue", { count: data.streakDays })}
          </span>
        </div>
        {data.verdict ? (
          <span className={`rounded-full px-3 py-1 text-xs font-bold ${VERDICT_STYLE[data.verdict]}`}>
            {t(
              data.verdict === "ahead"
                ? "verdictAhead"
                : data.verdict === "on-track"
                  ? "verdictOnTrack"
                  : "verdictBehind",
            )}
          </span>
        ) : null}
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-sm">
          <span className="font-semibold text-[#4A4A40]">{t("weekSessionsLabel")}</span>
          <span className="font-bold text-[#2C2C24]">
            {t("weekSessionsValue", { done: data.weekSessionsDone, target: data.weekTarget })}
          </span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDE8E1]">
          <div className="h-full rounded-full bg-[#5D7052] transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <p className="mt-3 text-xs font-semibold text-[#6E6A5B]">
        {t("adherenceLabel", { pct: data.adherencePct })}
      </p>
    </Card>
  );
}
