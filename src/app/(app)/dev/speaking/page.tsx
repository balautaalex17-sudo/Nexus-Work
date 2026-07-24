import { notFound } from "next/navigation";
import { Speaking } from "@/components/exercises/Speaking";
import { Section } from "@/components/ui/Section";
import { createClient } from "@/lib/supabase/server";
import type { SpeakingExercise } from "@/lib/exercises/types";

export const metadata = { title: "Speaking workspace preview" };

const PREVIEW_EMAIL = "test@nexuswork.app";

const interviewFixture: SpeakingExercise = {
  type: "speaking_part1",
  exam: "FCE",
  title: "Interview: Learning routines and free time",
  topic: "Learning routines and free time",
  examinerPersona: "A calm, professional Cambridge English examiner.",
  openingQuestion: "What do you enjoy doing when you have some time to yourself?",
  questionThemes: ["free time", "study routines", "friends", "future plans"],
};

const longTurnFixture: SpeakingExercise = {
  type: "ielts_speaking_part2",
  exam: "IELTS_A",
  title: "Long turn: A place that helps you concentrate",
  topic: "Places for focused work",
  topicCard: "Describe a place where you can concentrate well.",
  bulletPrompts: [
    "where this place is",
    "what it looks and sounds like",
    "what you usually do there",
    "why it helps you concentrate",
  ],
  roundOffQuestion: "Would you recommend this place to other students?",
};

export default async function DevSpeakingPage({
  searchParams,
}: {
  searchParams: Promise<{ kind?: string; mode?: string; state?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims?.email !== PREVIEW_EMAIL) notFound();

  const preview = await searchParams;
  const fixture = preview.kind === "long" ? longTurnFixture : interviewFixture;
  const sessionMode = preview.mode === "exam" ? "exam" : "practice";
  const developmentPreview =
    preview.state === "complete" ||
    preview.state === "reviewing" ||
    preview.state === "turn-error"
      ? preview.state
      : undefined;

  return (
    <Section maxWidth="xl" spacing="sm">
      <Speaking
        exercise={fixture}
        mode="active"
        sessionMode={sessionMode}
        developmentPreview={developmentPreview}
      />
    </Section>
  );
}
