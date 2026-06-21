import Link from "next/link";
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
          <p className="eyebrow mb-3 text-[#A85448]">Could not start the interview</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">Generation hiccup</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#78786C]">
            One of the four speaking parts didn&apos;t generate. Try again in a moment.
          </p>
          <Link href="/practice/speaking-interview">
            <Button>Try again</Button>
          </Link>
        </Card>
      </Section>
    );
  }

  return (
    <Section maxWidth="2xl" spacing="default">
      <p className="eyebrow mb-3">Full interview</p>
      <h1 className="mb-2 font-display text-4xl font-bold tracking-tight text-[#2C2C24] md:text-5xl">
        The complete speaking test.
      </h1>
      <p className="lede mb-8 max-w-2xl">
        All four FCE Speaking parts in order, just like the real exam. Each part is graded as you go;
        you&apos;ll get a combined score and per-part feedback at the end.
      </p>
      <InterviewSession parts={parts} />
    </Section>
  );
}
