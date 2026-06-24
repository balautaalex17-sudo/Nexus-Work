import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import type { DashboardSummary } from "@/actions/history";
import { trendLabel } from "@/lib/dashboard/format";

// The four headline stat cards (overall accuracy, recent trend, unresolved
// mistakes, completed papers). Moved here from the Dashboard so Diagnostics owns
// all measurement. Pure presentational server component.

export async function StatCards({ summary }: { summary: DashboardSummary }) {
  const nextFocus = summary.weakestPart ?? summary.partStats[0] ?? null;
  const t = await getTranslations("dashboard.statCards");
  const tTrend = await getTranslations("dashboard.trend");
  const trend = trendLabel(summary.trend);

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card shapeIndex={0} className="px-6 py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
          {t("overallAccuracy")}
        </p>
        <p className="font-display text-4xl font-bold text-[#183F73]">{summary.accuracy}%</p>
        <p className="mt-2 text-sm text-[#78786C]">
          {t("marksBanked", { score: summary.totalScore, max: summary.totalMax })}
        </p>
      </Card>
      <Card shapeIndex={5} className="px-6 py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
          {t("recentTrend")}
        </p>
        <p className="font-display text-4xl font-bold text-[#5D7052]">{summary.lastAccuracy}%</p>
        <p className="mt-2 text-sm text-[#78786C]">{tTrend(trend.key, trend.values)}</p>
      </Card>
      <Card shapeIndex={2} className="px-6 py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
          {t("unresolvedMistakes")}
        </p>
        <p className="font-display text-4xl font-bold text-[#A85448]">
          {summary.unresolvedMistakes}
        </p>
        <p className="mt-2 text-sm text-[#78786C]">{t("unresolvedHint")}</p>
      </Card>
      <Card shapeIndex={3} className="px-6 py-5">
        <p className="mb-2 text-xs font-bold uppercase tracking-widest text-[#78786C]">
          {t("completedPapers")}
        </p>
        <p className="font-display text-4xl font-bold text-[#2C2C24]">{summary.totalAttempts}</p>
        <p className="mt-2 text-sm text-[#78786C]">
          {nextFocus ? t("nextFocus", { part: nextFocus.partName }) : t("startWithOne")}
        </p>
      </Card>
    </div>
  );
}
