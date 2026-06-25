import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getCompletedPapers, getCustomDrillSets, getMistakeLog } from "@/actions/history";
import { getDailyTriage } from "@/actions/study";
import { DashboardMistakesHub } from "@/components/DashboardMistakesHub";
import { DailyTriage } from "@/components/study/DailyTriage";
import { Button } from "@/components/ui/Button";
import { Section } from "@/components/ui/Section";
import { EXAM_CODES, type Exam } from "@/lib/exercises/types";

interface MistakesPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

type Mode = "mistakes" | "drill" | "papers";
type PracticeMode = "similar" | "exact" | null;

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function modeFromParam(value: string | string[] | undefined): Mode {
  const mode = firstParam(value);
  if (mode === "drill" || mode === "sets") return "drill";
  if (mode === "papers" || mode === "attempts") return "papers";
  return "mistakes";
}

function levelFromParam(value: string | string[] | undefined): Exam | null {
  const level = firstParam(value);
  return EXAM_CODES.includes(level as Exam) ? (level as Exam) : null;
}

function practiceModeFromParam(value: string | string[] | undefined): PracticeMode {
  const mode = firstParam(value);
  return mode === "similar" || mode === "exact" ? mode : null;
}

// Quick readiness fact for the daily-focus header (merged in from the former
// /dashboard/today surface).
function StatChip({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border border-[#DED8CF] bg-white/70 px-4 py-2.5">
      <p className="text-[10px] font-bold uppercase tracking-widest text-[#78786C]">{label}</p>
      <p className="font-display text-xl font-bold leading-tight text-[#183F73]">{value}</p>
      {sub ? <p className="text-[11px] text-[#78786C]">{sub}</p> : null}
    </div>
  );
}

export default async function MistakesPage({ searchParams }: MistakesPageProps) {
  const params = (await searchParams) ?? {};

  const [mistakeLog, completedPapers, drillSets, triage] = await Promise.all([
    getMistakeLog(),
    getCompletedPapers(),
    getCustomDrillSets(),
    getDailyTriage(),
  ]);
  const t = await getTranslations("dashboard.today");

  return (
    <>
      {/* The daily-focus triage, merged in from the former /dashboard/today
          ("Focus") surface. Rendered only when there is data so a brand-new user
          doesn't see it stacked above the hub's own empty state. The hub below
          keeps its own page title (h1), so this section uses an h2. */}
      {triage.hasData ? (
        <Section maxWidth="2xl" spacing="sm">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow mb-3">{t("eyebrow")}</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
                {t("title")}
              </h2>
              <p className="lede mt-2 max-w-xl">{t("lede")}</p>
            </div>
            <Link href="/dashboard/plan">
              <Button variant="outline" size="sm">{t("viewFullPlan")}</Button>
            </Link>
          </div>

          <div className="mt-6 flex flex-wrap items-stretch gap-3">
            <StatChip label={t("readiness")} value={`${triage.readiness}%`} sub={triage.readinessBand} />
            {triage.cefrLevel ? <StatChip label={t("level")} value={triage.cefrLevel} /> : null}
            {triage.daysUntilExam != null ? (
              <StatChip label={t("toExam")} value={t("daysValue", { count: triage.daysUntilExam })} />
            ) : null}
          </div>

          <div className="mt-6">
            <DailyTriage data={triage} />
          </div>
        </Section>
      ) : null}

      <DashboardMistakesHub
        initialMode={modeFromParam(params.mode)}
        initialLevel={levelFromParam(params.level)}
        initialSetId={firstParam(params.setId)}
        initialPart={firstParam(params.part)}
        initialPracticeMode={practiceModeFromParam(params.practice)}
        mistakeLog={mistakeLog}
        completedPapers={completedPapers}
        drillSets={drillSets}
      />
    </>
  );
}
