import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getStudyFocus } from "@/actions/study";
import { getDiagnostics, getPacing, resolveViewedExam } from "@/actions/diagnostics";
import { getDashboardSummary } from "@/actions/history";
import { getVocabularyAction } from "@/actions/teaching";
import { contentLanguageForExam } from "@/lib/teaching/language";
import { examSchema, type Exam } from "@/lib/exercises/types";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { DoThisNextCard } from "@/components/dashboard/DoThisNextCard";
import { ExamSwitcher } from "@/components/dashboard/ExamSwitcher";
import { VocabSnapshotCard } from "@/components/dashboard/VocabSnapshotCard";
import { PacingPanel } from "@/components/diagnostics/PacingPanel";
import { ReadinessPanel } from "@/components/diagnostics/ReadinessPanel";
import { ScoreReport, type ScoreReportSkill } from "@/components/diagnostics/ScoreReport";
import { SkillBreakdown } from "@/components/diagnostics/SkillBreakdown";
import { ProgressChart } from "@/components/diagnostics/ProgressChart";
import { StatCards } from "@/components/diagnostics/StatCards";
import { RecommendedFocus } from "@/components/diagnostics/RecommendedFocus";
import { CompletedPapersTable } from "@/components/diagnostics/CompletedPapersTable";
import { PatternSummary } from "@/components/study/PatternSummary";
import { StartTour } from "@/components/tours/StartTour";

// The Dashboard is the welcoming landing page (login lands here). It opens with a
// greeting and the single adaptive "do this next" step, then shows the full
// progress analytics below — readiness, score report, skill breakdown, pacing,
// patterns, recommended focus, weekly trend, completed papers. This merges the
// former metric-free launchpad with the old "Progress"/Diagnostics surface; the
// decorative launchpad layer (animated readiness ring, full-page blobs, misty
// ridge, botanical flourishes, nav tiles) was removed in favour of this welcoming
// analytics home. A learner with no data sees the greeting + next step + a
// first-run empty state instead of the analytics sections.

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ exam?: string }>;
}) {
  // The selected exam scopes the WHOLE dashboard. It comes from `?exam=` (set by
  // the switcher for an instant view change), else the saved profile target, else
  // the most-attempted exam. Resolving here once keeps every section consistent.
  const sp = await searchParams;
  const examParam: Exam | undefined = examSchema.safeParse(sp?.exam).success
    ? (sp.exam as Exam)
    : undefined;
  const viewedExam = await resolveViewedExam(examParam);

  const [focus, diag, summary, pacing, vocab] = await Promise.all([
    getStudyFocus(viewedExam),
    getDiagnostics(viewedExam),
    getDashboardSummary(viewedExam),
    getPacing(viewedExam),
    getVocabularyAction(contentLanguageForExam(viewedExam)),
  ]);
  const action = focus.top;
  const t = await getTranslations("dashboard.home");
  const td = await getTranslations("dashboard.diagnostics");
  const tScore = await getTranslations("dashboard.scoreReport");

  const reportSkills: ScoreReportSkill[] = diag.skills.map((s) => ({
    label: s.label,
    accuracyPct: s.accuracyPct,
    band: s.band,
    hasData: s.hasData,
  }));

  return (
    <>
      <StartTour tours={diag.hasData ? ["dashboard"] : ["dashboardEmpty"]} />
      {/* Welcoming greeting */}
      <Section maxWidth="2xl" spacing="sm">
        <p className="eyebrow mb-3">{t("eyebrow")}</p>
        <h1 className="mb-3 font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
          {t("title")}
        </h1>
        <p className="lede max-w-xl">{t("lede")}</p>
        {focus.attemptsToday > 0 ? (
          <p className="eyebrow mt-4 text-[#5D7052]">{t("papersToday", { count: focus.attemptsToday })}</p>
        ) : null}
        <div className="mt-6">
          <ExamSwitcher current={diag.targetExam} />
        </div>
      </Section>

      {/* The single adaptive next step */}
      <Section maxWidth="2xl" spacing="sm">
        <div className="grid gap-5">
          <DoThisNextCard
            action={action}
            exam={viewedExam}
            weakest={focus.weakest}
            dueReviewCount={focus.dueReviewCount}
            minutes={focus.weakestMinutes}
            revealDelay={0.05}
          />
        </div>
      </Section>

      {!("error" in vocab) && (vocab.horizon.wordsKnown > 0 || vocab.horizon.learning > 0 || vocab.unknown.words.length > 0) ? (
        <Section maxWidth="2xl" spacing="sm">
          <VocabSnapshotCard horizon={vocab.horizon} stats={vocab.stats} />
        </Section>
      ) : null}

      {diag.hasData ? (
        <>
          <Section maxWidth="2xl" spacing="sm">
            <StatCards summary={summary} />
          </Section>

          <Section maxWidth="2xl" spacing="sm">
            <div className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
              <Card shapeIndex={2} className="px-6 py-6" data-tour="dash-readiness">
                <ReadinessPanel
                  overallReadiness={diag.overallReadiness}
                  overallBand={diag.overallBand}
                  formula={diag.formula}
                  skills={diag.skills}
                />
                {/* Zero-height marker at the card's actual bottom edge — the
                    tour tooltip anchors here (not the whole spotlighted
                    Card) so "placement: bottom" lands clear of the card's
                    own content instead of overlapping it. */}
                <div data-tour="dash-readiness-after" aria-hidden />
              </Card>
              <ScoreReport
                exam={diag.targetExam}
                skills={reportSkills}
                overallBand={diag.overallBand}
                overallReadiness={diag.overallReadiness}
                caption={tScore("caption", { count: diag.totalAttempts })}
              />
            </div>
          </Section>

          <Section maxWidth="2xl" spacing="sm">
            <div className="mb-5">
              <p className="eyebrow mb-2">{td("skillBreakdownEyebrow")}</p>
              <h2 className="font-display text-3xl text-[#2C2C24]">{td("skillBreakdownTitle")}</h2>
            </div>
            <SkillBreakdown skills={diag.skills} />
          </Section>

          {pacing.length > 0 ? (
            <Section maxWidth="2xl" spacing="sm">
              <div className="mb-5">
                <p className="eyebrow mb-2">{td("pacingEyebrow")}</p>
                <h2 className="font-display text-3xl text-[#2C2C24]">{td("pacingTitle")}</h2>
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
                  <p className="eyebrow mb-2">{td("progressEyebrow")}</p>
                  <h2 className="font-display text-3xl text-[#2C2C24]">{td("progressTitle")}</h2>
                </div>
                <Card shapeIndex={0} className="px-4 py-6 md:px-6" data-tour="dash-progress">
                  <ProgressChart points={diag.progress} />
                </Card>
              </div>
            </div>
          </Section>

          <Section maxWidth="2xl" spacing="default" data-tour="dash-papers">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="eyebrow mb-2">{td("completedEyebrow")}</p>
                <h2 className="font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
                  {td("completedTitle")}
                </h2>
              </div>
              <Link href="/practice">
                <Button variant="ghost" size="sm">
                  {td("chooseAnotherPaper")}
                </Button>
              </Link>
            </div>
            <CompletedPapersTable history={summary.history} />
            {/* Zero-height marker at the table's actual bottom edge — the
                tour tooltip anchors here (not the whole spotlighted
                Section) so it lands below the table's own rows instead of
                overlapping them, however many rows there are. */}
            <div data-tour="dash-papers-after" aria-hidden />
          </Section>
        </>
      ) : (
        <Section maxWidth="lg" spacing="default">
          <Card shapeIndex={3} className="py-12 text-center" data-tour="dash-empty">
            <p className="eyebrow mb-3">{td("emptyEyebrow")}</p>
            <h2 className="mb-3 font-display text-3xl text-[#2C2C24]">{td("emptyTitle")}</h2>
            <p className="mx-auto mb-6 max-w-xl text-[#676256]">{td("emptyBody")}</p>
            <div className="flex flex-wrap justify-center gap-3">
              <Link href={`/placement?exam=${viewedExam}`} data-tour="dash-empty-placement">
                <Button>{td("takePlacement")}</Button>
              </Link>
              <Link href="/practice" data-tour="dash-empty-practice">
                <Button variant="outline">{td("startPaper")}</Button>
              </Link>
            </div>
          </Card>
        </Section>
      )}
    </>
  );
}
