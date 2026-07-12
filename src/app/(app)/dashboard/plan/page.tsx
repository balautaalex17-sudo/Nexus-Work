import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ChevronRightIcon from "@hugeicons/core-free-icons/ChevronRightIcon";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getCommittedPlan } from "@/actions/studyPlan";
import { getVocabularyAction } from "@/actions/teaching";
import { contentLanguageForExam } from "@/lib/teaching/language";
import { VocabSnapshotCard } from "@/components/dashboard/VocabSnapshotCard";
import { PlanSetupForm } from "@/components/study/PlanSetupForm";
import { PlanTodayTasks } from "@/components/study/PlanTodayTasks";
import { PlanProgress } from "@/components/study/PlanProgress";
import { PlanTimeline } from "@/components/study/PlanTimeline";
import { PlanDriftNotice } from "@/components/study/PlanDriftNotice";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { EXAM_REGISTRY } from "@/lib/exams/registry";
import { createClient } from "@/lib/supabase/server";

// The committed study plan. Setup state collects the target exam, date, and
// availability and commits a generated plan; the active state is the daily driver
// (today's tasks + progress + the road-to-exam timeline); a passed exam date
// offers a fresh commitment.

async function readSavedExam(): Promise<{ exam: string; level: string; date: string }> {
  const supabase = await createClient();
  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  if (!userId) return { exam: "", level: "", date: "" };
  const { data: row } = await supabase
    .from("profiles")
    .select("target_exam, cefr_level, exam_date")
    .eq("id", userId)
    .maybeSingle();
  return {
    exam: (row?.target_exam as string | null) ?? "",
    level: (row?.cefr_level as string | null) ?? "",
    date: (row?.exam_date as string | null) ?? "",
  };
}

export default async function StudyPlanPage() {
  // Read the saved exam first (a fast single-row lookup) so the vocab snapshot
  // can be scoped to that exam's language, same as the Dashboard.
  const saved = await readSavedExam();
  const [{ view, diag }, t, vocab] = await Promise.all([
    getCommittedPlan(),
    getTranslations("dashboard.plan"),
    getVocabularyAction(contentLanguageForExam(saved.exam)),
  ]);

  const todayKey = new Date().toISOString().slice(0, 10);
  // A profile can carry a stale past exam date — don't pre-fill it (committing a
  // past date is meaningless and would bounce straight to the "passed" state).
  const setupDate = saved.date && saved.date >= todayKey ? saved.date : "";

  // No committed plan yet → setup + commit flow.
  if (!view) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("noDateTitle")}</h1>
          <p className="mx-auto mb-8 max-w-xl text-[#676256]">{t("noDateBody")}</p>
          <PlanSetupForm initialExam={saved.exam} initialLevel={saved.level} initialDate={setupDate} />
        </Card>
      </Section>
    );
  }

  // The committed exam date has passed → offer a fresh commitment.
  if (view.examPassed) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={5} className="py-12 text-center">
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("passedTitle")}</h1>
          <p className="mx-auto mb-8 max-w-xl text-[#676256]">{t("passedBody")}</p>
          <PlanSetupForm
            initialExam={saved.exam}
            initialLevel={saved.level}
            initialDate=""
            initialDaysPerWeek={view.daysPerWeek}
            initialMinutesPerDay={view.minutesPerDay}
          />
          <div className="mt-8">
            <Link href="/practice">
              <Button variant="outline">{t("keepPractising")}</Button>
            </Link>
          </div>
        </Card>
      </Section>
    );
  }

  const provenance = view.provenanceSkill
    ? t(
        view.provenanceSkill.source === "history"
          ? "provenanceHistory"
          : "provenancePlacement",
        { skill: view.provenanceSkill.label, pct: view.provenanceSkill.accuracyPct },
      )
    : t("provenanceNone");

  return (
    <Section maxWidth="2xl" spacing="sm" className="!pt-2 md:!pt-4">
      <Link href="/dashboard" className="begin-button !px-5 !py-2 !text-xs mb-4">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToDashboard")}
      </Link>
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            {t("daysToExam", {
              count: view.daysUntilExam ?? 0,
              exam: EXAM_REGISTRY[view.exam].display.title,
            })}
          </h1>
          <p className="lede max-w-2xl">
            {t("leadIn", { readiness: diag.overallReadiness, band: diag.overallBand })}
          </p>
          <p className="mt-3 max-w-2xl rounded-xl border border-[#5D7052]/25 bg-[#5D7052]/8 px-4 py-2.5 text-sm font-semibold text-[#3f5a4a]">
            <span className="font-bold text-[#2C2C24]">{t("why")}:</span> {provenance}
          </p>
          <PlanDriftNotice drift={view.drift} />
        </div>
      </div>

      {!("error" in vocab) && (vocab.horizon.wordsKnown > 0 || vocab.horizon.learning > 0 || vocab.unknown.words.length > 0) ? (
        <div className="mb-8">
          <VocabSnapshotCard horizon={vocab.horizon} stats={vocab.stats} />
        </div>
      ) : null}

      <div className="mb-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <h2 className="eyebrow mb-3">{t("todayHeading")}</h2>
          <PlanTodayTasks view={view} today={todayKey} />
        </div>
        <div>
          <h2 className="eyebrow mb-3">{t("progressHeading")}</h2>
          <PlanProgress data={view.progress} />
        </div>
      </div>

      <h2 className="eyebrow mb-3">{t("roadHeading")}</h2>
      <PlanTimeline view={view} />

      <details className="group mt-8">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-[#5D7052] [&::-webkit-details-marker]:hidden">
          <HugeiconsIcon icon={ChevronRightIcon}
            size={16} strokeWidth={2}
            aria-hidden
            className="transition-transform duration-300 group-open:rotate-90"
          />
          {t("updatePlan")}
        </summary>
        <Card shapeIndex={2} className="mt-4 p-5">
          <PlanSetupForm
            initialExam={saved.exam}
            initialLevel={saved.level}
            initialDate={saved.date}
            initialDaysPerWeek={view.daysPerWeek}
            initialMinutesPerDay={view.minutesPerDay}
            ctaLabel={t("refreshPlan")}
          />
        </Card>
      </details>
    </Section>
  );
}
