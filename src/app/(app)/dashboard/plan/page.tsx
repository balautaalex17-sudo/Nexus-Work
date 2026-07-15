import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import ChevronRightIcon from "@hugeicons/core-free-icons/ChevronRightIcon";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getCommittedPlan } from "@/actions/studyPlan";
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
  const saved = await readSavedExam();
  const [{ view, diag }, t] = await Promise.all([
    getCommittedPlan(),
    getTranslations("dashboard.plan"),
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
    <Section maxWidth="xl" spacing="sm" className="!pt-2 md:!pt-4">
      <Link href="/dashboard" className="begin-button !px-5 !py-2 !text-xs mb-4">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToDashboard")}
      </Link>
      <header className="mb-7 max-w-4xl">
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-2 font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
            {t("daysToExam", {
              count: view.daysUntilExam ?? 0,
              exam: EXAM_REGISTRY[view.exam].display.title,
            })}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-[#4A4A40] md:text-lg">
            {t("leadIn", { readiness: diag.overallReadiness, band: diag.overallBand })}
          </p>
          <p className="mt-3 max-w-3xl text-sm font-medium text-[#4A4A40]">
            <span className="font-bold text-[#2C2C24]">{t("why")}:</span> {provenance}
          </p>
          <PlanDriftNotice drift={view.drift} />
      </header>

      <section className="mb-10" aria-labelledby="today-plan-heading">
        <div className="mb-4 grid gap-3 md:grid-cols-[auto_minmax(24rem,36rem)] md:items-center md:justify-between">
          <h2 id="today-plan-heading" className="mb-0 font-display text-2xl font-bold text-[#2C2C24]">
            {t("todayHeading")}
          </h2>
          <div aria-labelledby="plan-progress-heading">
            <h3 id="plan-progress-heading" className="sr-only">
            {t("progressHeading")}
            </h3>
            <PlanProgress data={view.progress} />
          </div>
        </div>
        <PlanTodayTasks view={view} today={todayKey} />
      </section>

      <h2 id="plan-road-heading" className="mb-4 font-display text-2xl font-bold text-[#2C2C24]">
        {t("roadHeading")}
      </h2>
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
