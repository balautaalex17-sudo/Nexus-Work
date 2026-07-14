import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowLeft01Icon from "@hugeicons/core-free-icons/ArrowLeft01Icon";
import { getStudentPaperRowForTeacher } from "@/lib/classroom/paperView";
import { ReviewRenderer } from "@/components/ReviewRenderer";
import { WritingBrief } from "@/components/exercises/WritingBrief";
import { WritingFeedbackPanel } from "@/components/exercises/WritingFeedbackPanel";
import { PronunciationHeatmap } from "@/components/speaking/PronunciationHeatmap";
import { FluencyPanel } from "@/components/speaking/FluencyPanel";
import {
  exerciseSchema,
  writingPart1Zod,
  writingPart2Zod,
  type PartId,
  type SpeakingExercise,
} from "@/lib/exercises/types";
import { scoreExercise } from "@/lib/exercises/validators";
import { writingFeedbackSchema } from "@/lib/exercises/aiWritingFeedback";
import {
  writingMaxScore,
  writingOverallScore,
  writingRubricSpec,
} from "@/lib/exercises/writingRubric";
import { isWritingPart } from "@/lib/exercises/writing";
import { isSpeakingSlug } from "@/lib/exams/slugs";
import {
  speakingFeedbackSchema,
  speakingMaxBand,
  speakingTotalBand,
} from "@/lib/speaking/grade";
import { speakingRubricSpec } from "@/lib/exercises/speakingRubric";
import { PART_NAMES } from "@/lib/exercises/itemDetails";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";

interface PaperPageProps {
  params: Promise<{ classId: string; studentId: string; historyId: string }>;
}

function criterionLabelKey(id: string): string {
  return `criterion${id.charAt(0).toUpperCase()}${id.slice(1)}`;
}

// A teacher's READ-ONLY view of ONE of a student's completed papers — any type.
// getStudentPaperRowForTeacher gates on class-ownership + membership; the body
// reuses the same presentational panels the student's own review pages use, so
// there is no submit/retry affordance. Reading/UoE/listening → ReviewRenderer,
// writing → WritingFeedbackPanel, speaking → the speaking panels.
export default async function TeacherStudentPaperPage({ params }: PaperPageProps) {
  const { classId, studentId, historyId } = await params;
  const paper = await getStudentPaperRowForTeacher(classId, studentId, historyId);
  if (!paper) notFound();

  const { row, studentName } = paper;
  const part = String(row.part ?? "");
  const exam = String(row.exam ?? "");
  const t = await getTranslations("classroom");

  const backHref = `/classes/${classId}/student/${studentId}`;
  const title = studentName ? t("submissionTitle", { name: studentName }) : t("submissionUnnamed");
  const partLabel = PART_NAMES[part as PartId] ?? part;
  const created = new Date(String(row.created_at)).toLocaleString();

  const header = (
    <>
      <Link href={backHref} className="begin-button !px-5 !py-2 !text-xs mb-4">
        <HugeiconsIcon icon={ArrowLeft01Icon} size={14} strokeWidth={2} aria-hidden />
        {t("backToStudentProgress")}
      </Link>
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#2C2C24] md:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm text-[#676256]">
          <span className="mr-2 inline-flex rounded-full bg-[#E6DCCD] px-2.5 py-0.5 text-xs font-bold text-[#4A4A40]">
            {exam}
          </span>
          <span className="font-bold text-[#2C2C24]">{partLabel}</span>
          <span className="mx-2 text-[#DED8CF]">·</span>
          {t("completedOn", { time: created })}
        </p>
      </div>
    </>
  );

  // ── Writing ──────────────────────────────────────────────────────────────
  if (isWritingPart(part)) {
    const parsed =
      part === "writing_part1"
        ? writingPart1Zod.safeParse(row.exercise)
        : writingPart2Zod.safeParse(row.exercise);
    if (!parsed.success) notFound();
    const exercise = parsed.data;
    const fb = writingFeedbackSchema.safeParse(row.writing_feedback);
    const feedback = fb.success ? fb.data : null;
    const ua = (row.user_answers ?? {}) as Record<string, unknown>;
    const essay = typeof ua.essay === "string" ? ua.essay : "";
    const tw = await getTranslations("dashboard.writing");
    const total = feedback
      ? writingOverallScore(writingRubricSpec(exercise.exam), feedback.bands)
      : 0;
    const maxBand = writingMaxScore(writingRubricSpec(exercise.exam));

    return (
      <Section maxWidth="paper" spacing="sm">
        {header}
        <div className="space-y-6">
          <Card shapeIndex={1} className="space-y-4">
            <p className="eyebrow">{tw("taskBrief")}</p>
            <WritingBrief exercise={exercise} />
          </Card>
          <Card shapeIndex={4} className="space-y-3">
            <p className="eyebrow">{tw("yourResponse")}</p>
            <article
              className="passage-text rounded-[1.5rem] border border-[#DED8CF]/60 bg-[#FDFCF8] p-5"
              style={{ fontSize: "1.02rem", lineHeight: 1.85, whiteSpace: "pre-wrap" }}
            >
              {essay.trim().length > 0 ? essay : tw("noResponse")}
            </article>
          </Card>
          {feedback ? (
            <div>
              <p className="eyebrow mb-4">
                {tw("markerFeedback")} — {tw("totalBand")}{" "}
                <span className="font-bold text-[#2C2C24]">
                  {total} / {maxBand}
                </span>
              </p>
              <WritingFeedbackPanel feedback={feedback} exam={exercise.exam} />
            </div>
          ) : null}
        </div>
      </Section>
    );
  }

  // ── Speaking ─────────────────────────────────────────────────────────────
  if (isSpeakingSlug(part)) {
    const ex = exerciseSchema.safeParse(row.exercise);
    const fb = speakingFeedbackSchema.safeParse(row.speaking_feedback);
    if (!ex.success || !fb.success) notFound();
    const exercise = ex.data as SpeakingExercise;
    const feedback = fb.data;
    const spec = speakingRubricSpec(exercise.exam);
    const total = speakingTotalBand(feedback, spec);
    const max = speakingMaxBand(feedback, spec);
    const ts = await getTranslations("dashboard.speaking");

    const ua = (row.user_answers ?? {}) as Record<string, unknown>;
    const rawTurns = Array.isArray(ua.transcript) ? ua.transcript : [];
    const transcript = rawTurns
      .map((tt) => (tt && typeof tt === "object" ? (tt as Record<string, unknown>) : null))
      .filter((tt): tt is Record<string, unknown> => tt !== null)
      .map((tt) => ({ role: String(tt.role ?? ""), text: String(tt.text ?? "") }));

    return (
      <Section maxWidth="paper" spacing="sm">
        {header}
        <Card shapeIndex={1} className="mb-5 px-6 py-6">
          <p className="eyebrow mb-1">{ts("result")}</p>
          <h2 className="font-display text-3xl font-bold text-[#2C2C24]">
            {total} / {max}
          </h2>
          <p className="mt-3 text-[#4A4A40]">{feedback.overall}</p>
        </Card>

        <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {spec.criteria.map((c) => {
            const unavailable = c.audio && !feedback.pronunciationAvailable;
            const notes = feedback.notes[c.id] ?? [];
            return (
              <Card key={c.id} shapeIndex={2} className="px-5 py-4">
                <div className="flex items-baseline justify-between">
                  <p className="text-sm font-bold text-[#2C2C24]">
                    {ts.has(criterionLabelKey(c.id)) ? ts(criterionLabelKey(c.id)) : c.label}
                  </p>
                  <p className="font-display text-xl font-bold text-[#5D7052]">
                    {unavailable ? "—" : `${feedback.bands[c.id] ?? 0} / ${spec.scaleMax}`}
                  </p>
                </div>
                {notes.length > 0 ? (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-[#676256]">
                    {notes.map((note, i) => (
                      <li key={i}>{note}</li>
                    ))}
                  </ul>
                ) : null}
              </Card>
            );
          })}
        </div>

        {feedback.pronunciationDetail.length > 0 || feedback.fluency ? (
          <div className="mb-5 grid grid-cols-1 gap-3 lg:grid-cols-2">
            {feedback.pronunciationDetail.length > 0 ? (
              <PronunciationHeatmap words={feedback.pronunciationDetail} />
            ) : null}
            {feedback.fluency ? <FluencyPanel fluency={feedback.fluency} /> : null}
          </div>
        ) : null}

        <Card shapeIndex={3} className="px-6 py-6">
          <p className="eyebrow mb-3">{ts("transcript")}</p>
          <div className="space-y-3">
            {transcript.map((turn, i) => (
              <div key={i}>
                <p className="text-xs font-bold uppercase tracking-wide text-[#5D7052]">
                  {turn.role === "examiner"
                    ? ts("roleExaminer")
                    : turn.role === "peer"
                      ? ts("rolePeer")
                      : ts("roleYou")}
                </p>
                <p className="text-[#2C2C24]">{turn.text}</p>
              </div>
            ))}
          </div>
        </Card>
      </Section>
    );
  }

  // ── Reading / Use of English / Listening (auto-graded) ───────────────────
  const parsedExercise = exerciseSchema.safeParse(row.exercise);
  if (!parsedExercise.success) notFound();
  const exercise = parsedExercise.data;
  const userAnswers = (row.user_answers ?? {}) as Record<string, string>;
  const aiAccepted = (row.ai_accepted ?? {}) as Record<string, boolean>;
  const storedPerItem = row.per_item as Record<string, boolean> | null;
  const perItem = storedPerItem ?? scoreExercise(exercise, userAnswers, aiAccepted).perItem;
  const explanations = (row.explanations ?? {}) as Record<string, string>;

  return (
    <Section maxWidth="xl" spacing="sm">
      {header}
      <ReviewRenderer
        attemptId={String(row.id)}
        exercise={exercise}
        initialAnswers={userAnswers}
        initialResults={perItem}
        explanations={explanations}
      />
    </Section>
  );
}
