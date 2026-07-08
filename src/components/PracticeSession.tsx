"use client";

import Link from "next/link";
import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { submitAttemptAction } from "@/actions/practice";
import { submitWritingAction } from "@/actions/writing";
import { ExerciseRenderer } from "@/components/ExerciseRenderer";
import { Button } from "@/components/ui/Button";
import { PerfMarker } from "@/components/dev/PerfMarker";
import { partIdByType, type Exercise } from "@/lib/exercises/types";
import type { WhyThisFragment } from "@/lib/pool/poolFit";

interface PracticeSessionProps {
  exercise: Exercise;
  /** When set, this is a homework submission for an assignment (Phase 7). The
   * regenerate controls are hidden and the submit is tagged + deadline-gated. */
  assignmentId?: string;
  /** Pool-served only: honest fragments explaining why THIS exercise was
   * picked for this learner (weak area / vocabulary / topic / difficulty). */
  whyThis?: WhyThisFragment[];
  /** Pool-served only (Instant Item Bank U9): the bank row this exercise came
   * from, threaded through to the submit action for the calibration seam. */
  poolRowId?: string;
}

function WhyThisLine({ fragments }: { fragments: WhyThisFragment[] }) {
  const t = useTranslations("practice.whyThis");
  const parts = fragments
    .map((fragment) => {
      switch (fragment.kind) {
        case "grammar":
          return t("grammar", { topic: fragment.value.replace(/-/g, " ") });
        case "vocab":
          return t("vocab", { count: fragment.count ?? 0 });
        case "topic":
          return t("topic", { topic: fragment.value });
        case "difficulty":
          return t("difficulty", { level: fragment.value });
        default:
          return null;
      }
    })
    .filter(Boolean);
  if (parts.length === 0) return null;
  return (
    <p className="mx-auto mb-4 w-full max-w-3xl text-center text-xs text-[#78786C]">
      <span className="font-bold uppercase tracking-wide text-[#5D7052]">{t("label")}</span>
      {" · "}
      {parts.join(" · ")}
    </p>
  );
}

export function PracticeSession({ exercise, assignmentId, whyThis, poolRowId }: PracticeSessionProps) {
  const router = useRouter();
  const t = useTranslations("practice.session");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Wall-clock from when this exercise mounted to submit, for the pacing trainer.
  const startedAt = useRef(Date.now());

  const isWriting =
    exercise.type === "writing_part1" || exercise.type === "writing_part2";

  // "Another like this" regenerates a fresh exercise of the same exam + part.
  // The route already excludes the user's recent titles/topics, so it varies
  // the content rather than repeating it. Writing keeps its genre.
  //
  // We're already ON this exact URL, so a plain <Link> to it is a no-op (the
  // App Router won't re-run the server component). Push with a changing `r`
  // cache-buster instead — a new URL forces a real navigation, re-runs
  // generateExerciseAction, and shows the route's loading state.
  const partId = partIdByType[exercise.type];
  const anotherBase =
    "genre" in exercise && exercise.genre
      ? `/practice/${exercise.exam}/${partId}?genre=${encodeURIComponent(exercise.genre)}`
      : `/practice/${exercise.exam}/${partId}`;
  const goAnother = () => {
    const sep = anotherBase.includes("?") ? "&" : "?";
    router.push(`${anotherBase}${sep}r=${Date.now().toString(36)}`);
  };

  const handleSubmit = (answers: Record<string, string>) => {
    setError(null);
    startTransition(async () => {
      if (isWriting) {
        const essayText = String(answers.essay ?? "");
        const result = await submitWritingAction({ exercise, essayText });
        if ("error" in result) {
          setError(result.error);
          return;
        }
        router.push(`/dashboard/writing/${result.id}`);
        return;
      }
      const elapsedSec = Math.round((Date.now() - startedAt.current) / 1000);
      const result = await submitAttemptAction({
        exercise,
        userAnswers: answers,
        elapsedSec,
        assignmentId,
        poolRowId,
      });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.push(`/dashboard/history/${result.id}`);
    });
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      {process.env.NODE_ENV !== "production" && (
        <PerfMarker label={`gen ${exercise.exam}/${partId}`} category="exercise" />
      )}
      {/* Homework is a single fixed task — hide the regenerate / switch controls. */}
      {assignmentId ? null : (
        <div className="mx-auto mb-4 flex w-full max-w-[960px] flex-wrap items-center justify-center gap-3">
          <Button type="button" variant="outline" size="sm" onClick={goAnother}>
            {t("anotherLikeThis")}
          </Button>
          <Link href="/practice">
            <Button type="button" variant="ghost" size="sm">
              {t("practiceSomethingElse")}
            </Button>
          </Link>
        </div>
      )}
      {whyThis && whyThis.length > 0 ? <WhyThisLine fragments={whyThis} /> : null}
      {pending ? (
        <div className="mx-auto mb-4 flex w-full max-w-3xl items-center gap-3 rounded-full border border-[#DED8CF]/60 bg-white/80 px-6 py-3 text-sm text-[#78786C] shadow-soft backdrop-blur-md">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#5D7052]" />
          {isWriting ? t("markingWriting") : t("markingAnswers")}
        </div>
      ) : null}
      {error ? (
        <div className="mx-auto mb-4 w-full max-w-3xl rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </div>
      ) : null}
      <ExerciseRenderer
        exercise={exercise}
        mode="active"
        onSubmit={handleSubmit}
        submitting={pending}
      />
    </div>
  );
}
