"use client";

import { useCallback, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ExerciseRenderer } from "@/components/ExerciseRenderer";
import { Speaking } from "@/components/exercises/Speaking";
import { Button } from "@/components/ui/Button";
import { MockTimer } from "@/components/mock/MockTimer";
import {
  submitMockPaperAction,
  recordSpeakingAttemptsAction,
  abandonMockAction,
} from "@/actions/mock";
import type { MockSessionView } from "@/lib/mock/types";

// One timed paper of a mock sitting. The page keys this component on the
// session's stepIndex, so advancing to the next paper remounts it fresh.
//
// Mock semantics (KTD3): inside a paper, submitting a part LOCKS its answers and
// advances to the next part WITHOUT marking. The whole paper is scored once at
// the end (last part submitted, or the timer hits zero -> auto-submit).
export function MockRunner({ session }: { session: MockSessionView }) {
  const router = useRouter();
  const t = useTranslations("practice.runner");
  const { definition, progress } = session;
  const stepIndex = progress.stepIndex;
  const paper = definition.papers[stepIndex];
  const paperProgress = progress.papers[stepIndex];

  const [partIndex, setPartIndex] = useState(0);
  const answersRef = useRef<Record<string, Record<string, string>>>({});
  const elapsedRef = useRef<Record<string, number>>({});
  const partStartRef = useRef(Date.now());
  const speakingIdsRef = useRef<string[]>([]);
  const submittedRef = useRef(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const finishPaper = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setError(null);
    startTransition(async () => {
      const res = await submitMockPaperAction({
        sessionId: session.id,
        answersByPart: answersRef.current,
        elapsedByPart: elapsedRef.current,
      });
      if ("error" in res) {
        setError(res.error);
        submittedRef.current = false;
        return;
      }
      if (res.done) router.push(`/mock/${session.id}/results`);
      else router.refresh();
    });
  }, [router, session.id]);

  const finishSpeakingPaper = useCallback(() => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setError(null);
    startTransition(async () => {
      const res = await recordSpeakingAttemptsAction({
        sessionId: session.id,
        attemptIds: speakingIdsRef.current,
      });
      if ("error" in res) {
        setError(res.error);
        submittedRef.current = false;
        return;
      }
      if (res.done) router.push(`/mock/${session.id}/results`);
      else router.refresh();
    });
  }, [router, session.id]);

  if (!paper || !paperProgress) {
    return (
      <div className="mx-auto mt-12 max-w-xl px-6 text-center text-[#676256]">
        {t("unexpectedState")}{" "}
        <button className="underline" onClick={() => router.push("/practice")}>
          {t("backToPractice")}
        </button>
      </div>
    );
  }

  const totalParts = paper.parts.length;
  const isSpeakingPaper = paper.kind === "speaking";
  const currentPart = paper.parts[partIndex];
  const currentExercise = paperProgress.exercises[partIndex];

  const handlePartSubmit = (answers: Record<string, string>) => {
    answersRef.current[currentPart.part] = answers;
    elapsedRef.current[currentPart.part] = Math.round((Date.now() - partStartRef.current) / 1000);
    partStartRef.current = Date.now();
    if (partIndex + 1 < totalParts) setPartIndex(partIndex + 1);
    else finishPaper();
  };

  const handleSpeakingDone = (res: { id: string; total: number; max: number }) => {
    speakingIdsRef.current = [...speakingIdsRef.current, res.id];
    if (partIndex + 1 < totalParts) setPartIndex(partIndex + 1);
    else finishSpeakingPaper();
  };

  const onExpire = () => {
    if (isSpeakingPaper) finishSpeakingPaper();
    else finishPaper();
  };

  const endSitting = () => {
    startTransition(async () => {
      await abandonMockAction({ sessionId: session.id });
      router.push("/practice");
    });
  };

  return (
    <div className="px-4 sm:px-6 lg:px-8">
      <div className="sticky top-2 z-30 mx-auto mb-5 flex w-full max-w-[960px] flex-wrap items-center justify-between gap-3 rounded-full border border-[#DED8CF]/60 bg-white/85 px-4 py-3 shadow-soft backdrop-blur-md sm:px-6">
        <div className="flex items-baseline gap-3">
          {/* paper.label is mock-definition config (exam terminology); kept English. */}
          <span className="font-display text-lg text-[#2C2C24]">{paper.label}</span>
          <span className="text-sm text-[#676256]">
            {t("partOf", { current: partIndex + 1, total: totalParts })}
          </span>
        </div>
        <div className="flex items-center gap-4">
          {paperProgress.deadlineAt ? (
            <MockTimer deadlineAt={paperProgress.deadlineAt} onExpire={onExpire} />
          ) : null}
          <Button variant="ghost" size="sm" onClick={endSitting} disabled={pending}>
            {t("endSitting")}
          </Button>
        </div>
      </div>

      <div className="mx-auto mb-4 w-full max-w-[960px] rounded-md border border-[#8F5E35]/30 bg-[#8F5E35]/10 px-5 py-3 text-sm text-[#4A4A40]">
        {t("timedBanner")}
      </div>

      {pending ? (
        <div className="mx-auto mb-4 flex w-full max-w-3xl items-center gap-3 rounded-full border border-[#DED8CF]/60 bg-white/80 px-6 py-3 text-sm text-[#676256] shadow-soft">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[#5D7052]" />
          {isSpeakingPaper ? t("savingSpeaking") : t("markingNext")}
        </div>
      ) : null}
      {error ? (
        <div className="mx-auto mb-4 w-full max-w-3xl rounded-md border border-[#A85448]/30 bg-[#A85448]/10 px-5 py-3 text-sm font-bold text-[#A85448]">
          {error}
        </div>
      ) : null}

      {currentExercise ? (
        isSpeakingPaper ? (
          <Speaking
            key={`${stepIndex}-${partIndex}`}
            exercise={currentExercise}
            mode="active"
            sessionMode="exam"
            onSpeakingComplete={handleSpeakingDone}
          />
        ) : (
          <ExerciseRenderer
            key={`${stepIndex}-${partIndex}`}
            exercise={currentExercise}
            mode="active"
            onSubmit={handlePartSubmit}
            submitting={pending}
          />
        )
      ) : (
        <p className="mx-auto max-w-xl text-center text-[#676256]">{t("partMissing")}</p>
      )}

      {!isSpeakingPaper ? (
        <div className="mx-auto mt-6 flex w-full max-w-[960px] justify-center">
          <Button variant="outline" size="sm" onClick={finishPaper} disabled={pending}>
            {t("submitPaperNow")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
