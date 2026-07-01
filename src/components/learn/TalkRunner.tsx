"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Card } from "@/components/ui/Card";
import { Speaking } from "@/components/exercises/Speaking";
import { RecastDiff } from "./RecastDiff";
import { RewardReveal } from "./RewardReveal";
import { gradeSpeakingAction } from "@/actions/speaking";
import { completeConversationAction } from "@/actions/teachingConversation";
import type { SpeakingExercise } from "@/lib/exercises/types";
import type { ConversationResult } from "@/lib/teaching/feedTypes";

// The live "Talk about this" surface: run the conversation on the reused speaking
// loop (grading injected to persist mode='teaching'), then show the recast + the
// real reward. The whole loop degrades to text on Azure failure (Speaking.tsx).

type Phase = "talk" | "loading" | "recast" | "reward";

export function TalkRunner({ seed }: { seed: SpeakingExercise }) {
  const router = useRouter();
  const t = useTranslations("learn.conversation");
  const [phase, setPhase] = useState<Phase>("talk");
  const [result, setResult] = useState<ConversationResult | null>(null);

  function onComplete(res: { id: string; total: number; max: number }) {
    setPhase("loading");
    completeConversationAction(res.id).then((r) => {
      if ("error" in r) {
        router.push("/learn");
        return;
      }
      setResult(r.result);
      setPhase(r.result.recast ? "recast" : "reward");
    });
  }

  if (phase === "talk") {
    return (
      <Speaking
        exercise={seed}
        mode="active"
        gradeAction={(input) => gradeSpeakingAction({ ...input, mode: "teaching" })}
        onSpeakingComplete={onComplete}
      />
    );
  }

  if (phase === "loading") {
    return (
      <Card className="mx-auto max-w-md px-6 py-12 text-center">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#5D7052]">
          <span className="audio-spinner" /> {t("lookingAtHowYouDid")}
        </p>
      </Card>
    );
  }

  if (phase === "recast" && result?.recast) {
    return (
      <Card className="mx-auto max-w-md px-6 py-8">
        <RecastDiff recast={result.recast} onDone={() => setPhase("reward")} />
      </Card>
    );
  }

  return result ? (
    <Card shapeIndex={0} className="mx-auto max-w-lg px-6 py-8">
      <RewardReveal
        wordsLearned={result.reward.wordsLearned}
        wordsKnownAfter={result.reward.wordsKnownAfter}
        streakAfter={result.reward.streakAfter}
        praise={[result.reward.praise]}
        milestone={result.reward.milestone}
        onContinue={() => router.push("/learn")}
      />
    </Card>
  ) : null;
}
