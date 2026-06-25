import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getStudyPlan } from "@/actions/study";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

export default async function StudyPlanPage() {
  const { plan, diag } = await getStudyPlan();
  const t = await getTranslations("dashboard.plan");

  if (!plan.hasExamDate) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("noDateTitle")}</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#78786C]">{t("noDateBody")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/settings">
              <Button>{t("setExamDate")}</Button>
            </Link>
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
          <p className="mx-auto mb-6 max-w-xl text-[#78786C]">{t("passedBody")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/settings">
              <Button>{t("updateExamDate")}</Button>
            </Link>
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
            {t("daysToExam", { count: plan.daysUntil ?? 0, exam: diag.targetExam })}
          </h1>
          <p className="lede max-w-2xl">
            {t("leadIn", { readiness: diag.overallReadiness, band: diag.overallBand })}
          </p>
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
    </Section>
  );
}
