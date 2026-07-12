import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { getClassDiagnostics } from "@/lib/classroom/classDiagnostics";
import { ReadinessPanel } from "@/components/diagnostics/ReadinessPanel";
import { ScoreReport, type ScoreReportSkill } from "@/components/diagnostics/ScoreReport";
import { SkillBreakdown } from "@/components/diagnostics/SkillBreakdown";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

interface InsightsPageProps {
  params: Promise<{ classId: string }>;
}

// Class weak-area dashboard: the same diagnostics aggregation, over the union of
// the class members' history. Teacher-only (getClassDiagnostics gates it).
export default async function ClassInsightsPage({ params }: InsightsPageProps) {
  const { classId } = await params;
  const data = await getClassDiagnostics(classId);
  if (!data) notFound();
  const t = await getTranslations("classroom");
  const diag = data.diagnostics;

  return (
    <>
      <Section maxWidth="2xl" spacing="sm">
        <Link href={`/classes/${classId}`} className="begin-button !px-5 !py-2 !text-xs mb-4">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
          {t("backToRoster")}
        </Link>
        <h1 className="font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
          {t("insightsTitle")}
        </h1>
        <p className="mt-2 text-sm text-[#676256]">
          {data.className} · {t("members", { count: data.memberCount })}
        </p>
      </Section>

      {!diag.hasData ? (
        <Section maxWidth="2xl" spacing="sm">
          <Card shapeIndex={3} className="text-[#676256]">{t("insightsEmpty")}</Card>
        </Section>
      ) : (
        <>
          <Section maxWidth="2xl" spacing="sm">
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
              <Card shapeIndex={2} className="px-6 py-6">
                <ReadinessPanel
                  overallReadiness={diag.overallReadiness}
                  overallBand={diag.overallBand}
                  formula={diag.formula}
                  skills={diag.skills}
                />
              </Card>
              <ScoreReport
                exam={diag.targetExam}
                skills={diag.skills.map(
                  (s): ScoreReportSkill => ({
                    label: s.label,
                    accuracyPct: s.accuracyPct,
                    band: s.band,
                    hasData: s.hasData,
                  }),
                )}
                overallBand={diag.overallBand}
                overallReadiness={diag.overallReadiness}
              />
            </div>
          </Section>

          <Section maxWidth="2xl" spacing="default" tone="stone">
            <SkillBreakdown skills={diag.skills} />
          </Section>
        </>
      )}
    </>
  );
}
