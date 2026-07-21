import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { generateExerciseAction } from "@/actions/practice";
import { PracticeSession } from "@/components/PracticeSession";
import { PracticeGenerationFailure } from "@/components/practice/PracticePreparation";
import { examSupportsPart } from "@/lib/exams/registry";
import { formatPartLabel, PART_NAMES } from "@/lib/exercises/itemDetails";
import { examSchema, partSchema, type Exam, type PartId } from "@/lib/exercises/types";

const EXAM_LABELS: Record<string, string> = {
  KET: "A2 Key",
  PET: "B1 Preliminary",
  FCE: "B2 First",
  CAE: "C1 Advanced",
  CPE: "C2 Proficiency",
};

// Listening generation has a 90s per-attempt budget and may run a second
// attempt on a soft quality-guard miss (~180s worst case). Keep the function
// alive past that so a retry returns a real result instead of a platform 504.
export const maxDuration = 200;

interface PracticePartPageProps {
  params: Promise<{ exam: string; part: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

export default async function PracticePartPage({ params, searchParams }: PracticePartPageProps) {
  const { exam, part } = await params;
  const search = (await searchParams) ?? {};
  if (!examSchema.safeParse(exam).success || !partSchema.safeParse(part).success) {
    notFound();
  }
  // Reject parts the exam doesn't offer (e.g. a direct URL to an IELTS reading
  // part). The selector already only links supported parts.
  if (!examSupportsPart(exam as Exam, part as PartId)) {
    notFound();
  }

  const genre = firstParam(search.genre);
  const generated = await generateExerciseAction(exam as Exam, part as PartId, genre);
  if ("error" in generated) {
    const t = await getTranslations("practice.generationFailed");
    const retryHref = genre
      ? `/practice/${exam}/${part}?genre=${encodeURIComponent(genre)}`
      : `/practice/${exam}/${part}`;
    return (
      <div className="px-4 pb-10 pt-5 sm:px-6 md:pt-8 lg:px-8">
        <PracticeGenerationFailure
          examLabel={EXAM_LABELS[exam] ?? exam}
          partName={PART_NAMES[part] ?? formatPartLabel(part)}
          eyebrow={t("eyebrow")}
          heading={t("heading")}
          error={generated.error}
          hint={t("hint")}
          retryHref={retryHref}
          retryLabel={t("tryAgain")}
          backHref="/practice"
          backLabel={t("backToSelector")}
        />
      </div>
    );
  }

  // `r` is the "Another like this" cache-buster. Key on it so a regenerated
  // exercise remounts PracticeSession cleanly rather than reusing stale answer
  // state from the previous questions.
  const variant = firstParam(search.r) ?? "base";
  return (
    <div className="exercise-ready-enter">
      <PracticeSession
        key={variant}
        exercise={generated.exercise}
        whyThis={generated.whyThis}
        poolRowId={generated.poolRowId}
      />
    </div>
  );
}
