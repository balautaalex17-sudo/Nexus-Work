import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { DashboardSummary } from "@/actions/history";

// Recommended-focus block (weakest part + strongest part + drill CTAs). Moved
// here from the Dashboard. Pure presentational server component.

export async function RecommendedFocus({ summary }: { summary: DashboardSummary }) {
  const t = await getTranslations("dashboard.recommendedFocus");
  return (
    <Card shapeIndex={1} className="overflow-hidden p-0">
      <div className="border-b border-dashed border-[#DED8CF] p-6">
        <p className="eyebrow mb-2">{t("eyebrow")}</p>
        <h2 className="font-display text-3xl text-[#2C2C24]">
          {summary.weakestPart ? summary.weakestPart.partName : t("baseline")}
        </h2>
        <p className="mt-2 text-[#676256]">
          {summary.weakestPart
            ? t("weakDetail", {
                accuracy: summary.weakestPart.accuracy,
                count: summary.weakestPart.mistakes,
              })
            : t("baselineHint")}
        </p>
      </div>
      <div className="space-y-4 p-6">
        <div className="rounded-md border border-[#DED8CF] bg-[#FFFCF4] p-4">
          <p className="mb-1 text-xs font-bold uppercase tracking-widest text-[#676256]">
            {t("strongestPart")}
          </p>
          <p className="font-display text-xl text-[#2C2C24]">
            {summary.strongestPart
              ? `${summary.strongestPart.partName} (${summary.strongestPart.accuracy}%)`
              : t("noDataYet")}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/dashboard/mistakes?mode=drill">
            <Button size="sm">{t("startDrill")}</Button>
          </Link>
          <Link href="/dashboard/mistakes">
            <Button variant="outline" size="sm">
              {t("manageMistakes")}
            </Button>
          </Link>
        </div>
      </div>
    </Card>
  );
}
