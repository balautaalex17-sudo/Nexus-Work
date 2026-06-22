import Link from "next/link";
import { getDiagnostics, getPacing } from "@/actions/diagnostics";
import { getDashboardSummary } from "@/actions/history";
import { PacingPanel } from "@/components/diagnostics/PacingPanel";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { ReadinessPanel } from "@/components/diagnostics/ReadinessPanel";
import { ScoreReport, type ScoreReportSkill } from "@/components/diagnostics/ScoreReport";
import { SkillBreakdown } from "@/components/diagnostics/SkillBreakdown";
import { ProgressChart } from "@/components/diagnostics/ProgressChart";
import { StatCards } from "@/components/diagnostics/StatCards";
import { RecommendedFocus } from "@/components/diagnostics/RecommendedFocus";
import { CompletedPapersTable } from "@/components/diagnostics/CompletedPapersTable";
import { PatternSummary } from "@/components/study/PatternSummary";

export default async function DiagnosticsPage() {
  const [diag, summary, pacing] = await Promise.all([
    getDiagnostics(),
    getDashboardSummary(),
    getPacing(),
  ]);

  if (!diag.hasData) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3">Progress</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">Know where you stand.</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#78786C]">
            Once you have completed a few papers, this page maps your accuracy by skill, estimates
            your exam readiness, and tracks your progress over time. New here? Take the quick
            placement test to set your starting level.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/placement">
              <Button>Take the placement test</Button>
            </Link>
            <Link href="/practice">
              <Button variant="outline">Start a paper</Button>
            </Link>
          </div>
        </Card>
      </Section>
    );
  }

  const reportSkills: ScoreReportSkill[] = diag.skills.map((s) => ({
    label: s.label,
    accuracyPct: s.accuracyPct,
    band: s.band,
    hasData: s.hasData,
  }));

  return (
    <>
      <Section maxWidth="2xl" spacing="sm">
        <p className="eyebrow mb-3">Diagnostics</p>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
              Am I ready?
            </h1>
            <p className="lede max-w-2xl">
              Your readiness for {diag.targetExam}, mapped from {diag.totalAttempts} attempt
              {diag.totalAttempts === 1 ? "" : "s"}. Read-only — nothing here costs you a paper.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            {diag.cefrLevel ? (
              <span className="inline-flex items-center rounded-full bg-[#E6DCCD] px-4 py-2 text-sm font-bold text-[#4A4A40]">
                Level: {diag.cefrLevel}
              </span>
            ) : (
              <Link href="/placement">
                <Button variant="outline" size="sm">Take placement test</Button>
              </Link>
            )}
            <Link href="/practice">
              <Button variant="ghost" size="sm">New paper</Button>
            </Link>
          </div>
        </div>
      </Section>

      <Section maxWidth="2xl" spacing="sm">
        <StatCards summary={summary} />
      </Section>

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
            skills={reportSkills}
            overallBand={diag.overallBand}
            overallReadiness={diag.overallReadiness}
            caption={`Based on your ${diag.totalAttempts} most recent attempt${
              diag.totalAttempts === 1 ? "" : "s"
            }.`}
          />
        </div>
      </Section>

      <Section maxWidth="2xl" spacing="sm">
        <div className="mb-5">
          <p className="eyebrow mb-2">Skill breakdown</p>
          <h2 className="font-display text-3xl text-[#2C2C24]">Where your marks come from.</h2>
        </div>
        <SkillBreakdown skills={diag.skills} />
      </Section>

      {pacing.length > 0 ? (
        <Section maxWidth="2xl" spacing="sm">
          <div className="mb-5">
            <p className="eyebrow mb-2">Pacing</p>
            <h2 className="font-display text-3xl text-[#2C2C24]">Are you fast enough?</h2>
          </div>
          <PacingPanel rows={pacing} />
        </Section>
      ) : null}

      <Section maxWidth="2xl" spacing="sm">
        <PatternSummary />
      </Section>

      <Section maxWidth="2xl" tone="stone" spacing="default">
        <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <RecommendedFocus summary={summary} />
          <div>
            <div className="mb-5">
              <p className="eyebrow mb-2">Progress over time</p>
              <h2 className="font-display text-3xl text-[#2C2C24]">Accuracy by week.</h2>
            </div>
            <Card shapeIndex={0} className="px-4 py-6 md:px-6">
              <ProgressChart points={diag.progress} />
            </Card>
          </div>
        </div>
      </Section>

      <Section maxWidth="2xl" spacing="default">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-2">Completed papers</p>
            <h2 className="font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
              Review what changed.
            </h2>
          </div>
          <Link href="/practice">
            <Button variant="ghost" size="sm">
              Choose another paper
            </Button>
          </Link>
        </div>
        <CompletedPapersTable history={summary.history} />
      </Section>
    </>
  );
}
