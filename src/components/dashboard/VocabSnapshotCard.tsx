import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import type { VocabHorizonData, VocabularyStats } from "@/lib/teaching/feedTypes";

// A compact, honest vocab summary — reused on the Dashboard and the Study Plan
// page (vocab pipeline tier-1: give vocabulary real visibility outside the Learn
// section, without duplicating the Vocabulary tab's full detail).

export async function VocabSnapshotCard({
  horizon,
  stats,
}: {
  horizon: VocabHorizonData;
  stats: VocabularyStats;
}) {
  const t = await getTranslations("dashboard.vocab");
  return (
    <Card shapeIndex={4} className="px-6 py-6">
      <p className="eyebrow mb-2">{t("eyebrow")}</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">{t("title")}</h2>
      <div className="mt-4 flex flex-wrap gap-5">
        <Stat value={horizon.wordsKnown} label={t("known")} />
        <Stat value={horizon.learning} label={t("learning")} />
        <Stat value={`+${stats.thisWeek}`} label={t("thisWeek")} />
      </div>
      {horizon.dueCount > 0 ? (
        <Link href="/learn/review" className="submit-btn mt-5">
          {t("reviewDue", { count: horizon.dueCount })}
        </Link>
      ) : (
        <Link href="/learn" className="begin-button mt-5">
          {t("keepReading")}
        </Link>
      )}
    </Card>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div>
      <p className="font-display text-xl font-bold leading-none text-[#2C2C24]">{value}</p>
      <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#6E6A5B]">{label}</p>
    </div>
  );
}
