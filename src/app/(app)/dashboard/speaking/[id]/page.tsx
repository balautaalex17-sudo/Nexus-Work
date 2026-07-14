import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { BlobField } from "@/components/ui/BlobField";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { exerciseSchema, type SpeakingExercise } from "@/lib/exercises/types";
import {
  speakingFeedbackSchema,
  speakingMaxBand,
  speakingTotalBand,
} from "@/lib/speaking/grade";
import { speakingRubricSpec } from "@/lib/exercises/speakingRubric";
import { isSpeakingSlug } from "@/lib/exams/slugs";
import { formatPartLabel } from "@/lib/exercises/itemDetails";
import { PronunciationHeatmap } from "@/components/speaking/PronunciationHeatmap";
import { FluencyPanel } from "@/components/speaking/FluencyPanel";

interface SpeakingAttemptPageProps {
  params: Promise<{ id: string }>;
}

// dashboard.speaking i18n label key for a rubric criterion id (criterion + PascalCase).
function criterionLabelKey(id: string): string {
  return `criterion${id.charAt(0).toUpperCase()}${id.slice(1)}`;
}

export default async function SpeakingAttemptPage({ params }: SpeakingAttemptPageProps) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) notFound();

  const { data, error } = await supabase
    .from("history")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (error || !data) notFound();

  const part = String(data.part ?? "");
  // Admit both Cambridge speaking_part* and IELTS ielts_speaking_* (and nothing
  // else) — a bare startsWith("speaking_part") would 404 IELTS speaking reviews.
  if (!isSpeakingSlug(part)) notFound();

  const parsedExercise = exerciseSchema.safeParse(data.exercise);
  const parsedFeedback = speakingFeedbackSchema.safeParse(data.speaking_feedback);
  if (!parsedExercise.success || !parsedFeedback.success) notFound();

  const exercise = parsedExercise.data as SpeakingExercise;
  const feedback = parsedFeedback.data;
  const spec = speakingRubricSpec(exercise.exam);
  const total = speakingTotalBand(feedback, spec);
  const max = speakingMaxBand(feedback, spec);

  const transcript = (() => {
    const ua = (data.user_answers ?? {}) as Record<string, unknown>;
    const raw = Array.isArray(ua.transcript) ? ua.transcript : [];
    return raw
      .map((t) => (t && typeof t === "object" ? (t as Record<string, unknown>) : null))
      .filter((t): t is Record<string, unknown> => t !== null)
      .map((t) => ({ role: String(t.role ?? ""), text: String(t.text ?? "") }));
  })();

  const practiceHref = `/practice/${exercise.exam}/${part}`;
  const t = await getTranslations("dashboard.speaking");

  return (
    <Section maxWidth="paper" spacing="sm" className="overflow-hidden">
      <BlobField
        blobs={[
          { shape: 0, color: "#5D7052", size: 320, top: "-100px", right: "10%", opacity: 0.12 },
          { shape: 4, color: "#8F5E35", size: 240, bottom: "-80px", left: "-60px", opacity: 0.18 },
        ]}
      />
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-3 text-sm">
        <div className="flex flex-wrap items-baseline gap-2 text-[#676256]">
          <span className="rounded-full bg-[#E6DCCD] px-3 py-1 text-xs font-bold text-[#4A4A40]">
            {exercise.exam}
          </span>
          <span className="rounded-full bg-[#5D7052]/10 px-3 py-1 text-xs font-bold text-[#5D7052]">
            {formatPartLabel(part)}
          </span>
          <span className="ml-2">{new Date(String(data.created_at)).toLocaleString()}</span>
        </div>
        <Link href={practiceHref} className="no-underline font-bold text-[#5D7052] hover:text-[#486040] hover:no-underline">
          {t("practiceAgain")}
        </Link>
      </div>

      <Card shapeIndex={1} className="mb-5 px-6 py-6">
        <p className="eyebrow mb-1">{t("result")}</p>
        <h1 className="font-display text-3xl font-bold text-[#2C2C24]">
          {total} / {max}
        </h1>
        {!feedback.pronunciationAvailable ? (
          <p className="mt-1 text-xs text-[#A85448]">{t("pronunciationUnavailable")}</p>
        ) : null}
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
                  {t.has(criterionLabelKey(c.id)) ? t(criterionLabelKey(c.id)) : c.label}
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
        <p className="eyebrow mb-3">{t("transcript")}</p>
        {feedback.turnFeedback.length > 0 ? (
          <p className="mb-3 text-sm text-[#676256]">{t("turnsAnnotated")}</p>
        ) : null}
        <div className="space-y-3">
          {(() => {
            let candidateIndex = -1;
            return transcript.map((turn, i) => {
              const isCandidate = turn.role === "candidate";
              if (isCandidate) candidateIndex += 1;
              const annotation = isCandidate
                ? feedback.turnFeedback[candidateIndex]
                : undefined;
              return (
                <div key={i}>
                  <p className="text-xs font-bold uppercase tracking-wide text-[#5D7052]">
                    {turn.role === "examiner"
                      ? t("roleExaminer")
                      : turn.role === "peer"
                        ? t("rolePeer")
                        : t("roleYou")}
                  </p>
                  <p className="text-[#2C2C24]">{turn.text}</p>
                  {annotation?.note ? (
                    <p className="mt-1 rounded-xl border-l-2 border-[#8F5E35] bg-[#8F5E35]/[0.08] px-3 py-1.5 text-sm text-[#9A6730]">
                      {annotation.note}
                    </p>
                  ) : null}
                </div>
              );
            });
          })()}
        </div>
      </Card>

      <div className="mt-6 flex justify-center">
        <Link href="/practice" className="no-underline hover:no-underline">
          <Button variant="outline">{t("practiceSomethingElse")}</Button>
        </Link>
      </div>
    </Section>
  );
}
