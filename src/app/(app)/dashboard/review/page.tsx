import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { getReviewQueue } from "@/actions/study";
import { resolveViewedExam } from "@/actions/diagnostics";
import { examSchema } from "@/lib/exercises/types";
import { SimilarMistakePracticeSession } from "@/components/SimilarMistakePracticeSession";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

// Today's review queue: oldest unresolved mistakes first, capped. Drilling an
// item marks it reviewed-for-today (similarPractice.lastPracticedAt), so it
// drops out of the queue and the list drains. Distinct from /dashboard/mistakes,
// which is the full browse/manage hub.
export default async function ReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ exam?: string | string[] }>;
}) {
  const params = await searchParams;
  const parsed = examSchema.safeParse(params.exam);
  const exam = await resolveViewedExam(parsed.success ? parsed.data : undefined);
  const queue = await getReviewQueue(exam);
  const t = await getTranslations("dashboard.review");

  if (queue.length === 0) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3">{t("eyebrow")}</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("caughtUpTitle")}</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#676256]">{t("caughtUpBody")}</p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/practice">
              <Button>{t("startPaper")}</Button>
            </Link>
            <Link href="/dashboard/mistakes">
              <Button variant="outline">{t("browseAll")}</Button>
            </Link>
          </div>
        </Card>
      </Section>
    );
  }

  return (
    <Section maxWidth="2xl" spacing="sm">
      <p className="eyebrow mb-3">{t("eyebrow")}</p>
      <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        {t("title", { count: queue.length })}
      </h1>
      <p className="lede mb-8 max-w-2xl">{t("lede")}</p>
      <SimilarMistakePracticeSession
        key={exam}
        mistakes={queue}
        title={t("sessionTitle")}
        description={t("sessionDescription", { count: queue.length })}
      />
    </Section>
  );
}
