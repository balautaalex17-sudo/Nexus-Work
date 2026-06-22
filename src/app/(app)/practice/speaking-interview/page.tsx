import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { generateExerciseAction } from "@/actions/practice";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { InterviewSession } from "@/components/speaking/InterviewSession";
import type { PartId, SpeakingExercise } from "@/lib/exercises/types";

// Generating four speaking parts is up to four model calls; keep the function
// alive well past that.
export const maxDuration = 200;

const INTERVIEW_PARTS: PartId[] = [
  "speaking_part1",
  "speaking_part2",
  "speaking_part3",
  "speaking_part4",
];

export default async function SpeakingInterviewPage() {
  const t = await getTranslations("practice.interview");
  // Speaking is FCE-only in this app.
  const generated = await Promise.all(
    INTERVIEW_PARTS.map((part) => generateExerciseAction("FCE", part)),
  );

  const parts: SpeakingExercise[] = [];
  for (const g of generated) {
    if ("error" in g) break;
    parts.push(g.exercise as SpeakingExercise);
  }

  if (parts.length < INTERVIEW_PARTS.length) {
    return (
      <Section maxWidth="lg" spacing="default">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3 text-[#A85448]">{t("errorEyebrow")}</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("errorHeading")}</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#78786C]">{t("errorBody")}</p>
          <Link href="/practice/speaking-interview">
            <Button>{t("tryAgain")}</Button>
          </Link>
        </Card>
      </Section>
    );
  }

  return (
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-3">{t("eyebrow")}</p>
      <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        {t("heading")}
      </h1>
      <p className="lede mb-8 max-w-2xl">{t("lede")}</p>
      <InterviewSession parts={parts} />
    </Section>
  );
}
