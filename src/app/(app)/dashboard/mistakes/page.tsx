import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getCompletedPapers, getCustomDrillSets, getMistakeLog } from "@/actions/history";
import { DashboardMistakesHub } from "@/components/DashboardMistakesHub";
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

export default async function MistakesPage({ searchParams }: MistakesPageProps) {
  const params = (await searchParams) ?? {};

  const [mistakeLog, completedPapers, drillSets] = await Promise.all([
    getMistakeLog(),
    getCompletedPapers(),
    getCustomDrillSets(),
  ]);
  const t = await getTranslations("dashboard.today");

  return (
    <>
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

      {/* "View full plan" entry point, after the main hub (not on top). */}
      <Section maxWidth="2xl" spacing="sm">
        <div className="flex justify-center border-t border-[#E6DCCD] pt-8">
          <Link href="/dashboard/plan">
            <Button variant="outline" size="sm">{t("viewFullPlan")}</Button>
          </Link>
        </div>
      </Section>
    </>
  );
}
