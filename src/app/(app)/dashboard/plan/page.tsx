import Link from "next/link";
import { getStudyPlan } from "@/actions/study";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

export default async function StudyPlanPage() {
  const { plan, diag } = await getStudyPlan();

  if (!plan.hasExamDate) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3">Study plan</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">Set your exam date.</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#78786C]">
            Add your exam date in Settings and we&apos;ll build a week-by-week plan that front-loads
            your weakest skills and leaves time for a full mixed review.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/settings">
              <Button>Set exam date</Button>
            </Link>
            <Link href="/dashboard/today">
              <Button variant="outline">Today&apos;s focus</Button>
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
          <p className="eyebrow mb-3">Study plan</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">Your exam date has passed.</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#78786C]">
            Update your exam date in Settings to plan for the next sitting, or keep practising to
            hold your level.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/settings">
              <Button>Update exam date</Button>
            </Link>
            <Link href="/practice">
              <Button variant="outline">Keep practising</Button>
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
          <p className="eyebrow mb-3">Study plan</p>
          <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
            {plan.daysUntil} day{plan.daysUntil === 1 ? "" : "s"} to {diag.targetExam}.
          </h1>
          <p className="lede max-w-2xl">
            A week-by-week plan that targets your weakest skills first and ends with a full timed
            review. Readiness now: {diag.overallReadiness}% ({diag.overallBand}).
          </p>
        </div>
        <Link href="/dashboard/today">
          <Button variant="outline" size="sm">Today&apos;s focus</Button>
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
