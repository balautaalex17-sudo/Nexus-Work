import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { generateExerciseAction } from "@/actions/practice";
import { PracticeSession } from "@/components/PracticeSession";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { examSchema, partSchema, type Exam, type PartId } from "@/lib/exercises/types";

// Listening homework may run a long generation; keep the function alive past it.
export const maxDuration = 200;

interface AssignmentPageProps {
  params: Promise<{ classId: string; assignmentId: string }>;
}

// The authoritative launch path for homework: it threads assignmentId through
// to the submit so the attempt is TAGGED and deadline-gated. Doing the same part
// via the normal selector stays untagged and does not count.
export default async function AssignmentPage({ params }: AssignmentPageProps) {
  const { classId, assignmentId } = await params;
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/login");

  // RLS: a class member can read their class's assignments; non-members get null.
  const { data: assignment } = await supabase
    .from("assignments")
    .select("exam, part, custom_test_id, deadline")
    .eq("id", assignmentId)
    .maybeSingle();
  if (!assignment) notFound();

  const t = await getTranslations("classroom");

  // Custom-test assignments are launched via the Phase C flow, not here.
  if (assignment.custom_test_id) notFound();

  const exam = examSchema.safeParse(assignment.exam);
  const part = partSchema.safeParse(assignment.part);
  if (!exam.success || !part.success) notFound();

  // Already submitted → show the result instead of letting them re-do it.
  const { data: existing } = await supabase
    .from("history")
    .select("id")
    .eq("assignment_id", assignmentId)
    .eq("user_id", userId)
    .maybeSingle();
  if (existing) redirect(`/dashboard/history/${existing.id}`);

  // Server-side auto-lock (never the client clock).
  const deadline = assignment.deadline as string | null;
  const locked = deadline && Date.now() > new Date(deadline).getTime();
  if (locked) {
    return (
      <Section maxWidth="lg" spacing="sm">
        <Card shapeIndex={3} className="py-12 text-center">
          <p className="eyebrow mb-3 text-[#A85448]">{t("homeworkClosedEyebrow")}</p>
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("homeworkClosedTitle")}</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#676256]">
            {t("homeworkClosedAt", { time: new Date(deadline).toLocaleString() })}
          </p>
          <Link href={`/classes/${classId}`}>
            <Button variant="outline">{t("backToClasses")}</Button>
          </Link>
        </Card>
      </Section>
    );
  }

  const generated = await generateExerciseAction(exam.data as Exam, part.data as PartId);
  if ("error" in generated) {
    return (
      <Section maxWidth="lg" spacing="sm">
        <Card shapeIndex={3} className="py-12 text-center">
          <h1 className="mb-3 font-display text-3xl text-[#2C2C24]">{t("homeworkGenFailed")}</h1>
          <p className="mx-auto mb-6 max-w-xl text-[#676256]">{generated.error}</p>
          <Link href={`/classes/${classId}`}>
            <Button variant="outline">{t("backToClasses")}</Button>
          </Link>
        </Card>
      </Section>
    );
  }

  return (
    <>
      <Section maxWidth="lg" spacing="sm">
        <p className="eyebrow mb-1">{t("homeworkEyebrow")}</p>
        {deadline ? (
          <p className="text-sm text-[#676256]">
            {t("homeworkDueBy", { time: new Date(deadline).toLocaleString() })}
          </p>
        ) : null}
      </Section>
      <PracticeSession exercise={generated.exercise} assignmentId={assignmentId} />
    </>
  );
}
