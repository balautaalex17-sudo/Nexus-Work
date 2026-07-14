import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { getWritingAttemptById } from "@/actions/history";
import { WritingBrief } from "@/components/exercises/WritingBrief";
import { WritingFeedbackPanel } from "@/components/exercises/WritingFeedbackPanel";
import { BlobField } from "@/components/ui/BlobField";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import {
  writingMaxScore,
  writingOverallScore,
  writingRubricSpec,
} from "@/lib/exercises/writingRubric";
import {
  WRITING_GENRE_LABEL,
  type WritingPartId,
  writingExamSpec,
  writingWordTarget,
} from "@/lib/exercises/writing";

interface WritingAttemptPageProps {
  params: Promise<{ id: string }>;
}

export default async function WritingAttemptPage({ params }: WritingAttemptPageProps) {
  const { id } = await params;
  const attempt = await getWritingAttemptById(id);
  if (!attempt) notFound();

  const { exercise, feedback, essayText, row } = attempt;
  const part = exercise.type as WritingPartId;
  const spec = writingExamSpec(exercise.exam, part);
  const rubric = writingRubricSpec(exercise.exam);
  const total = writingOverallScore(rubric, feedback.bands);
  const maxBand = writingMaxScore(rubric);
  const wordCount = essayText.trim().length > 0 ? essayText.trim().split(/\s+/).length : 0;
  const practiceHref = `/practice/${exercise.exam}/${part}?genre=${encodeURIComponent(exercise.genre)}`;
  const t = await getTranslations("dashboard.writing");
  const tg = await getTranslations("practice.genres");

  return (
    <>
      <Section maxWidth="paper" spacing="sm" className="overflow-hidden">
        <BlobField
          blobs={[
            { shape: 0, color: "#5D7052", size: 320, top: "-100px", right: "10%", opacity: 0.12 },
            { shape: 4, color: "#8F5E35", size: 240, bottom: "-80px", left: "-60px", opacity: 0.18 },
          ]}
        />
        <div className="flex flex-wrap items-baseline justify-between gap-3 text-sm">
          <div className="flex flex-wrap items-baseline gap-2 text-[#676256]">
            <span className="rounded-full bg-[#E6DCCD] px-3 py-1 text-xs font-bold text-[#4A4A40]">
              {exercise.exam}
            </span>
            <span className="rounded-full bg-[#5D7052]/10 px-3 py-1 text-xs font-bold text-[#5D7052]">
              {spec.selectorLabel}
            </span>
            <span className="rounded-full bg-[#8F5E35]/15 px-3 py-1 text-xs font-bold text-[#9A6730]">
              {tg(exercise.genre)}
            </span>
            <span className="ml-2">{new Date(row.created_at).toLocaleString()}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <Link
              href="/dashboard/mistakes?mode=papers"
              className="no-underline font-bold text-[#5D7052] hover:text-[#486040] hover:no-underline"
            >
              {t("backToCompleted")}
            </Link>
            <Link href={practiceHref} className="no-underline hover:no-underline">
              <Button variant="outline" size="sm">{t("practiceAnother", { label: spec.selectorLabel })}</Button>
            </Link>
            <Link href="/practice" className="no-underline hover:no-underline">
              <Button size="sm">{t("practiceSomethingElse")}</Button>
            </Link>
          </div>
        </div>

        <h1 className="mt-6 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
          {exercise.title}
        </h1>

        <div className="mt-8">
          <p className="lede">
            {t("totalBand")}{" "}
            <span className="font-bold text-[#2C2C24]">
              {total} / {maxBand}
            </span>{" "}
            - {t("wordsWritten", { count: wordCount, target: writingWordTarget(exercise.exam, part) })}
          </p>
        </div>
      </Section>

      <Section maxWidth="paper" spacing="sm">
        <div className="space-y-6">
          <Card shapeIndex={1} className="space-y-6">
            <div>
              <p className="eyebrow mb-2">{t("taskBrief")}</p>
              <WritingBrief exercise={exercise} />
            </div>
          </Card>

          <Card shapeIndex={4} className="space-y-4">
            <div className="flex items-baseline justify-between">
              <p className="eyebrow">{t("yourResponse")}</p>
              <span className="text-xs font-bold uppercase tracking-widest text-[#676256]">
                {t("wordsLabel", { count: wordCount })}
              </span>
            </div>
            <article
              className="passage-text rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FDFCF8] p-5"
              style={{ fontSize: "1.02rem", lineHeight: 1.85, whiteSpace: "pre-wrap" }}
            >
              {essayText.trim().length > 0 ? essayText : t("noResponse")}
            </article>
          </Card>
        </div>
      </Section>

      <Section maxWidth="paper" spacing="default">
        <p className="eyebrow mb-4">{t("markerFeedback")}</p>
        <WritingFeedbackPanel feedback={feedback} exam={exercise.exam} />
      </Section>
    </>
  );
}
