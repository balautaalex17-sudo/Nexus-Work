import { CaretRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getStudyPlan } from "@/actions/study";
import { PlanExamForm } from "@/components/study/PlanExamForm";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { EXAM_REGISTRY } from "@/lib/exams/registry";
import { createClient } from "@/lib/supabase/server";

// The target exam + exam date that drive the plan are collected here (not in
// Settings): when no date is set, the form is the primary call to action; once a
// plan exists it stays editable behind a small disclosure.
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
  const [{ plan, diag }, saved, t] = await Promise.all([
    getStudyPlan(),
    readSavedExam(),
    getTranslations("dashboard.plan"),
  ]);

  if (!plan.hasExamDate) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("noDateTitle")}</h1>
          <p className="mx-auto mb-8 max-w-xl text-[#78786C]">{t("noDateBody")}</p>
          <PlanExamForm initialExam={saved.exam} initialLevel={saved.level} initialDate={saved.date} />
          <div className="mt-8">
            <Link href="/dashboard/mistakes">
              <Button variant="outline">{t("todaysFocus")}</Button>
            </Link>
          </div>
        </Card>
      </Section>
    );
  }

  if (plan.examPassed) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={5} className="py-12 text-center">
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("passedTitle")}</h1>
          <p className="mx-auto mb-8 max-w-xl text-[#78786C]">{t("passedBody")}</p>
          <PlanExamForm initialExam={saved.exam} initialLevel={saved.level} initialDate={saved.date} />
          <div className="mt-8">
            <Link href="/practice">
              <Button variant="outline">{t("keepPractising")}</Button>
            </Link>
          </div>
        </Card>
      </Section>
    );
  }

  return (
    <Section maxWidth="2xl" spacing="default">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            {t("daysToExam", {
              count: plan.daysUntil ?? 0,
              exam: EXAM_REGISTRY[diag.targetExam].display.title,
            })}
          </h1>
          <p className="lede max-w-2xl">
            {t("leadIn", { readiness: diag.overallReadiness, band: diag.overallBand })}
          </p>
          {plan.provenance && (
            <p className="mt-3 max-w-2xl rounded-xl border border-[#5D7052]/25 bg-[#5D7052]/8 px-4 py-2.5 text-sm font-semibold text-[#3f5a4a]">
              <span className="font-bold text-[#2C2C24]">{t("why")}:</span> {plan.provenance}
            </p>
          )}
        </div>
        <Link href="/dashboard/mistakes">
          <Button variant="outline" size="sm">{t("todaysFocus")}</Button>
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {plan.blocks.map((block, i) => (
          <Card key={i} shapeIndex={i % 6} className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-xl font-bold text-[#2C2C24]">{block.weekLabel}</p>
              <span className="text-xs font-bold uppercase tracking-widest text-[#78786C]">
                {block.dateRange}
              </span>
            </div>
            <ul className="space-y-2">
              {block.focus.map((f, j) => (
                <li key={j} className="flex items-start gap-2 text-sm text-[#4A4A40]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#5D7052]" />
                  {f}
                </li>
              ))}
            </ul>
          </Card>
        ))}
      </div>

      <details className="group mt-8">
        <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-bold text-[#5D7052] [&::-webkit-details-marker]:hidden">
          <CaretRight
            size={16}
            weight="bold"
            aria-hidden
            className="transition-transform duration-300 group-open:rotate-90"
          />
          {t("updateExamDate")}
        </summary>
        <Card shapeIndex={2} className="mt-4 p-5">
          <PlanExamForm initialExam={saved.exam} initialLevel={saved.level} initialDate={saved.date} />
        </Card>
      </details>
    </Section>
  );
}
