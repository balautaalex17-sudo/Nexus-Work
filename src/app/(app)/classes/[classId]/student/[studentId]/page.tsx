import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { getStudentView } from "@/lib/classroom/studentView";
import { ReadinessPanel } from "@/components/diagnostics/ReadinessPanel";
import { ScoreReport, type ScoreReportSkill } from "@/components/diagnostics/ScoreReport";
import { SkillBreakdown } from "@/components/diagnostics/SkillBreakdown";
import { ProgressChart } from "@/components/diagnostics/ProgressChart";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import type { PartId } from "@/lib/exercises/types";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

interface StudentPageProps {
  params: Promise<{ classId: string; studentId: string }>;
}

// A teacher's READ-ONLY view of a student's diagnostics. Authorization is RLS:
// getStudentView returns null unless the caller teaches this student. The reused
// diagnostics renderers have no submit/retry/delete affordances, so the view is
// read-only by construction.
export default async function StudentProgressPage({ params }: StudentPageProps) {
  const { classId, studentId } = await params;
  const view = await getStudentView(studentId);
  if (!view) notFound();

  const t = await getTranslations("classroom");
  const tScore = await getTranslations("dashboard.scoreReport");
  const diag = view.diagnostics;
  const title = view.displayName
    ? t("studentProgressTitle", { name: view.displayName })
    : t("studentProgressUnnamed");

  return (
    <>
      <Section maxWidth="2xl" spacing="sm">
        <Link href={`/classes/${classId}`} className="begin-button !px-5 !py-2 !text-xs mb-4">
          <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
          {t("backToRoster")}
        </Link>
        <h1 className="font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[#676256]">{t("readOnlyNote")}</p>
      </Section>

      {!diag.hasData ? (
        <Section maxWidth="2xl" spacing="sm">
          <Card shapeIndex={3} className="text-[#676256]">{t("studentNoData")}</Card>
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
                caption={tScore("caption", { count: diag.totalAttempts })}
              />
            </div>
          </Section>

          <Section maxWidth="2xl" spacing="sm">
            <SkillBreakdown skills={diag.skills} />
          </Section>

          {diag.progress.length > 0 ? (
            <Section maxWidth="2xl" spacing="default" tone="stone">
              <Card shapeIndex={0} className="px-4 py-6 md:px-6">
                <ProgressChart points={diag.progress} />
              </Card>
            </Section>
          ) : null}
        </>
      )}

      {view.papers.length > 0 ? (
        <Section maxWidth="2xl" spacing="sm">
          <h2 className="mb-4 font-display text-2xl text-[#2C2C24]">
            {t("completedPapersTitle")}
          </h2>
          <div className="flex flex-col gap-3">
            {view.papers.map((p) => (
              <Link
                key={p.id}
                href={`/classes/${classId}/student/${studentId}/paper/${p.id}`}
                title={t("viewPaper")}
                className="group"
              >
                <Card className="flex items-center justify-between gap-3 transition-colors group-hover:border-[#5D7052]/50">
                  <div>
                    <p className="font-bold text-[#2C2C24]">
                      {p.exam} · {PART_NAMES[p.part as PartId] ?? p.part}
                    </p>
                    <p className="text-xs text-[#676256]">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <span className="shrink-0 font-bold text-[#4A4A40]">
                    {p.score}/{p.maxScore}
                  </span>
                </Card>
              </Link>
            ))}
          </div>
        </Section>
      ) : null}
    </>
  );
}
