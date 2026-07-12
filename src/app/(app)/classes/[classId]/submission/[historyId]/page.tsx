import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { getSubmissionForTeacher } from "@/lib/classroom/submissionView";
import { ReviewRenderer } from "@/components/ReviewRenderer";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import { Section } from "@/components/ui/Section";

interface SubmissionPageProps {
  params: Promise<{ classId: string; historyId: string }>;
}

// A teacher's READ-ONLY view of a student's actual submitted paper (questions,
// their answers, correct answers, explanations). getSubmissionForTeacher gates
// on class ownership + assignment membership; ReviewRenderer is purely
// presentational, so the view has no submit/retry affordance by construction.
export default async function TeacherSubmissionPage({ params }: SubmissionPageProps) {
  const { classId, historyId } = await params;
  const sub = await getSubmissionForTeacher(classId, historyId);
  if (!sub) notFound();

  const t = await getTranslations("classroom");
  const partLabel = PART_NAMES[sub.part] ?? sub.part;
  const title = sub.studentName
    ? t("submissionTitle", { name: sub.studentName })
    : t("submissionUnnamed");

  return (
    <Section maxWidth="xl" spacing="sm">
      <Link
        href={`/classes/${classId}/gradebook`}
        className="begin-button !px-5 !py-2 !text-xs mb-4"
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToGradebook")}
      </Link>

      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[#676256]">
          <span className="mr-2 inline-flex rounded-full bg-[#E6DCCD] px-2.5 py-0.5 text-xs font-bold text-[#4A4A40]">
            {sub.exam}
          </span>
          <span className="font-bold text-[#2C2C24]">{partLabel}</span>
          <span className="mx-2 text-[#DED8CF]">·</span>
          {t("submittedOn", { time: new Date(sub.createdAt).toLocaleString() })}
        </p>
      </div>

      <ReviewRenderer
        attemptId={sub.attemptId}
        exercise={sub.exercise}
        initialAnswers={sub.userAnswers}
        initialResults={sub.perItem}
        explanations={sub.explanations}
      />
    </Section>
  );
}
