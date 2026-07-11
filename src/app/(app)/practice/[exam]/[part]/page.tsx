import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { generateExerciseAction } from "@/actions/practice";
import { PracticeSession } from "@/components/PracticeSession";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { examSchema, partSchema, type Exam, type PartId } from "@/lib/exercises/types";
import { examSupportsPart } from "@/lib/exams/registry";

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
      <Section maxWidth="lg" spacing="sm">
        <Card shapeIndex={3} className="text-center py-12">
          <p className="eyebrow mb-3 text-[#A85448]">{t("eyebrow")}</p>
          <h1 className="font-display text-3xl text-[#2C2C24] mb-3">{t("heading")}</h1>
          {/* generated.error is server/AI output — rendered verbatim (R6). */}
          <p className="text-[#676256] max-w-xl mx-auto mb-2">{generated.error}</p>
          <p className="text-sm text-[#676256] mb-6">{t("hint")}</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link href="/practice">
              <Button variant="outline">{t("backToSelector")}</Button>
            </Link>
            <Link href={retryHref}>
              <Button>{t("tryAgain")}</Button>
            </Link>
          </div>
        </Card>
      </Section>
    );
  }

  // `r` is the "Another like this" cache-buster. Key on it so a regenerated
  // exercise remounts PracticeSession cleanly rather than reusing stale answer
  // state from the previous questions.
  const variant = firstParam(search.r) ?? "base";
  return (
    <PracticeSession
      key={variant}
      exercise={generated.exercise}
      whyThis={generated.whyThis}
      poolRowId={generated.poolRowId}
    />
  );
}
