"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { submitAttemptAction } from "@/actions/practice";
import { ExerciseRenderer } from "@/components/ExerciseRenderer";
import type { Exercise } from "@/lib/exercises/types";

// Thin runner for an exercise the learner generated from their own content
// (paste-text or word-list). Submits through the SAME path as normal practice
// (submitAttemptAction -> history -> review), so it persists, scores, explains,
// and feeds diagnostics/mistakes. Deliberately omits the "Another like this"
// button: that would regenerate from the standard topic generator, not the
// learner's content. Only auto-marked types reach this (part1/part2/part5).
export function GeneratedExerciseRunner({ exercise }: { exercise: Exercise }) {
  const router = useRouter();
  const t = useTranslations("practice.wordList");
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const startedAt = useRef(Date.now());

  const handleSubmit = (answers: Record<string, string>) => {
    setError(null);
    startTransition(async () => {
      const elapsedSec = Math.round((Date.now() - startedAt.current) / 1000);
      const result = await submitAttemptAction({ exercise, userAnswers: answers, elapsedSec });
      if ("error" in result) {
        setError(result.error);
        return;
      }
      router.push(`/dashboard/history/${result.id}`);
    });
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      {pending ? (
        <div className="mx-auto mb-4 flex w-full max-w-3xl items-center gap-3 rounded-full border border-[#DED8CF]/60 bg-white/80 px-6 py-3 text-sm text-[#78786C] shadow-soft backdrop-blur-md">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#5D7052]" />
          {t("markingAnswers")}
        </div>
      ) : null}
      {error ? (
        <div className="mx-auto mb-4 w-full max-w-3xl rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </div>
      ) : null}
      <ExerciseRenderer exercise={exercise} mode="active" onSubmit={handleSubmit} submitting={pending} />
    </div>
  );
}
