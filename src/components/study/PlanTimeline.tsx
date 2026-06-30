import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import { diagnosticSkillLabels } from "@/lib/diagnostics/skills";
import type { CommittedPlanView } from "@/lib/study/planTypes";

// The road to exam day: the FROZEN committed weekly skill emphasis, with the
// current week highlighted and each week showing how many active days it has had.
// Skill names use the shared diagnostic labels (consistent with the Diagnostics
// surface; not separately localized). Dates are derived live from committed_at.

export async function PlanTimeline({ view }: { view: CommittedPlanView }) {
  const t = await getTranslations("dashboard.plan");

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {view.weeklyFocus.map((week, i) => {
        const isCurrent = i === view.currentWeekIndex;
        const isPast = i < view.currentWeekIndex;
        const focusText =
          week.kind === "taper"
            ? t("taperFocus")
            : week.skills.map((s) => diagnosticSkillLabels[s]).join(" · ");
        return (
          <Card
            key={i}
            shapeIndex={i % 6}
            className={`p-5 transition-all ${
              isCurrent ? "ring-2 ring-[#5D7052]/40" : isPast ? "opacity-70" : ""
            }`}
          >
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="font-display text-xl font-bold text-[#2C2C24]">
                {isCurrent ? t("thisWeek") : t("week", { n: i + 1 })}
              </p>
              <span className="text-xs font-bold uppercase tracking-widest text-[#78786C]">
                {view.weekDateRanges[i]}
              </span>
            </div>
            <p className="text-sm font-semibold text-[#4A4A40]">{focusText}</p>
            {(isCurrent || isPast) && view.weekActiveCounts[i] > 0 ? (
              <p className="mt-2 text-xs font-semibold text-[#5D7052]">
                {t("weekActiveDays", { count: view.weekActiveCounts[i] })}
              </p>
            ) : null}
          </Card>
        );
      })}
    </div>
  );
}
