import { getTranslations } from "next-intl/server";
import { diagnosticSkillLabels } from "@/lib/diagnostics/skills";
import type { CommittedPlanView } from "@/lib/study/planTypes";

// The road to exam day: the FROZEN committed weekly skill emphasis, with the
// current week highlighted and each week showing how many active days it has had.
// Skill names use the shared diagnostic labels (consistent with the Diagnostics
// surface; not separately localized). Dates are derived live from committed_at.

export async function PlanTimeline({ view }: { view: CommittedPlanView }) {
  const t = await getTranslations("dashboard.plan");

  return (
    <ol
      aria-labelledby="plan-road-heading"
      className="grid gap-x-6 overflow-hidden rounded-2xl border border-[#DED8CF] bg-[#FEFEFA] p-3 md:grid-cols-2 md:p-4 xl:grid-cols-3"
    >
      {view.weeklyFocus.map((week, i) => {
        const isCurrent = i === view.currentWeekIndex;
        const isPast = i < view.currentWeekIndex;
        const focusText =
          week.kind === "taper"
            ? t("taperFocus")
            : week.skills.map((s) => diagnosticSkillLabels[s]).join(" · ");
        return (
          <li
            key={i}
            aria-current={isCurrent ? "step" : undefined}
            className={`min-w-0 border-b border-[#DED8CF] px-3 py-4 ${
              isCurrent ? "rounded-xl border-b-transparent bg-[#EEF2EB]" : isPast ? "opacity-60" : ""
            }`}
          >
            <div className="mb-1 flex items-baseline justify-between gap-3">
              <p className={`mb-0 font-display font-bold text-[#2C2C24] ${isCurrent ? "text-lg" : "text-base"}`}>
                {isCurrent ? t("thisWeek") : t("week", { n: i + 1 })}
              </p>
              <span className="shrink-0 text-xs font-semibold text-[#676256]">
                {view.weekDateRanges[i]}
              </span>
            </div>
            <p className="mb-0 text-sm font-semibold text-[#4A4A40]">{focusText}</p>
            {(isCurrent || isPast) && view.weekActiveCounts[i] > 0 ? (
              <p className="mt-1 mb-0 text-xs font-semibold text-[#5D7052]">
                {t("weekActiveDays", { count: view.weekActiveCounts[i] })}
              </p>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
