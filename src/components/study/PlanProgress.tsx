import { HugeiconsIcon } from "@hugeicons/react";
import FlameIcon from "@hugeicons/core-free-icons/FlameIcon";
import { getTranslations } from "next-intl/server";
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
    <div className="rounded-xl border border-[#DED8CF] bg-[#FEFEFA] px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <div className="flex items-center gap-1.5">
          {data.streakDays > 0 ? (
            <HugeiconsIcon icon={FlameIcon} size={17} strokeWidth={2.25} className="text-[#8F5E35]" aria-hidden />
          ) : null}
          <span className="text-sm font-bold text-[#2C2C24]">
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
        <span className="ml-auto text-sm font-bold text-[#2C2C24]">
          {t("weekSessionsValue", { done: data.weekSessionsDone, target: data.weekTarget })}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <span className="hidden shrink-0 text-xs font-semibold text-[#676256] sm:inline">
          {t("weekSessionsLabel")}
        </span>
        <div
          role="progressbar"
          aria-label={t("weekSessionsLabel")}
          aria-valuemin={0}
          aria-valuemax={data.weekTarget}
          aria-valuenow={data.weekSessionsDone}
          className="h-2 flex-1 overflow-hidden rounded-full bg-[#EDE8E1]"
        >
          <div
            className="h-full rounded-full bg-[#5D7052] transition-[width] duration-500 motion-reduce:transition-none"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="hidden text-xs font-semibold text-[#676256] lg:inline">
          {t("adherenceLabel", { pct: data.adherencePct })}
        </span>
      </div>
      <p className="mt-2 mb-0 text-xs font-semibold text-[#676256] lg:hidden">
        {t("adherenceLabel", { pct: data.adherencePct })}
      </p>
    </div>
  );
}
