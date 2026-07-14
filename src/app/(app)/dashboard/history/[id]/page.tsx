import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getAttemptById } from "@/actions/history";
import { ReviewRenderer } from "@/components/ReviewRenderer";
import { Button } from "@/components/ui/Button";

interface HistoryPageProps {
  params: Promise<{ id: string }>;
}

export default async function HistoryReviewPage({ params }: HistoryPageProps) {
  const { id } = await params;
  const attempt = await getAttemptById(id);
  if (!attempt) notFound();
  if (attempt.exercise.type === "writing_part1" || attempt.exercise.type === "writing_part2") {
    redirect(`/dashboard/writing/${id}`);
  }

  const partLabel =
    attempt.row.part === "listening_part1"
      ? "Listening Part 1"
      : attempt.row.part.replace("part", "Part ");
  const practiceHref = `/practice/${attempt.row.exam}/${attempt.row.part}`;
  const t = await getTranslations("dashboard.history");

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="mx-auto mb-6 flex w-full max-w-[960px] flex-wrap items-baseline justify-between gap-3 text-sm">
        <span className="text-[#676256]">
          <span className="mr-2 inline-flex rounded-full bg-[#E6DCCD] px-2.5 py-0.5 text-xs font-bold text-[#4A4A40]">
            {attempt.row.exam}
          </span>
          <span className="font-bold text-[#2C2C24]">{partLabel}</span>
          <span className="mx-2 text-[#DED8CF]">-</span>
          {new Date(attempt.row.created_at).toLocaleString()}
        </span>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <Link
            href="/dashboard/mistakes?mode=papers"
            className="no-underline font-bold text-[#5D7052] hover:text-[#486040] hover:no-underline"
          >
            {t("backToCompleted")}
          </Link>
          <Link href={practiceHref} className="no-underline hover:no-underline">
            <Button size="sm">{t("practiceAnother", { label: partLabel })}</Button>
          </Link>
          <Link href="/practice" className="no-underline hover:no-underline">
            <Button variant="outline" size="sm">{t("practiceSomethingElse")}</Button>
          </Link>
          <Link href={`/print/attempt/${id}`} className="no-underline hover:no-underline">
            <Button variant="ghost" size="sm">{t("printPdf")}</Button>
          </Link>
        </div>
      </div>
      <ReviewRenderer
        attemptId={attempt.row.id}
        exercise={attempt.exercise}
        initialAnswers={attempt.userAnswers}
        initialResults={attempt.perItem}
        explanations={attempt.explanations}
      />
    </div>
  );
}
