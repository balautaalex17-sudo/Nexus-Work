"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon";
import { Card } from "@/components/ui/Card";
import { Section } from "@/components/ui/Section";
import { BlobField } from "@/components/ui/BlobField";
import { cn } from "@/lib/utils";
import { reward } from "@/lib/teaching/stub";
import { WarmRetrieval } from "./WarmRetrieval";
import { Reader } from "./Reader";
import { ListeningBlock } from "./ListeningBlock";
import { Conversation } from "./Conversation";
import { RecastDiff } from "./RecastDiff";
import { RewardReveal } from "./RewardReveal";

// The daily loop shell — orchestrates the input-skewed [0]–[3] loop plus the
// reward payoff. A "short on time?" link collapses to speak + recast (graceful
// degrade — the loop never feels all-or-nothing). Stub-driven; the live version
// wraps the real session/content actions.

const STEPS = [
  { id: "warm", label: "Warm-up" },
  { id: "read", label: "Read" },
  { id: "listen", label: "Listen" },
  { id: "speak", label: "Speak" },
  { id: "recast", label: "Feedback" },
] as const;

type Phase = (typeof STEPS)[number]["id"] | "reward";

export function SessionFlow() {
  const router = useRouter();
  const t = useTranslations("learn.session");
  const [phase, setPhase] = useState<Phase>("warm");

  const go = (p: Phase) => {
    if (typeof window !== "undefined") window.scrollTo({ top: 0, behavior: "smooth" });
    setPhase(p);
  };

  const stepIdx = STEPS.findIndex((s) => s.id === phase);

  return (
    <div className="relative">
      <BlobField
        animate
        blobs={[
          { color: "#5D7052", size: 380, top: "-6%", left: "-10%", opacity: 0.08, shape: 0 },
          { color: "#8F5E35", size: 320, bottom: "2%", right: "-8%", opacity: 0.08, shape: 2 },
        ]}
      />

      <Section maxWidth="md" className="!pt-4">
        {phase !== "reward" && (
          <div className="mb-6 flex items-center gap-3">
            <button
              type="button"
              onClick={() => router.push("/learn")}
              aria-label={t("exitSession")}
              className="flex h-9 w-9 flex-none items-center justify-center rounded-full text-[#676256] transition-colors hover:bg-black/5"
            >
              <HugeiconsIcon icon={Cancel01Icon} size={18} strokeWidth={2} aria-hidden />
            </button>

            <ol className="flex flex-1 items-center justify-center gap-1.5">
              {STEPS.map((s, i) => {
                const done = i < stepIdx;
                const cur = i === stepIdx;
                return (
                  <li key={s.id} className="flex items-center gap-1.5">
                    <span
                      className={cn(
                        "flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold transition-colors",
                        done
                          ? "bg-[#5D7052] text-white"
                          : cur
                            ? "bg-[#5D7052]/15 text-[#5D7052] ring-2 ring-[#5D7052]/40"
                            : "bg-[#F0EBE5] text-[#6E6A5B]",
                      )}
                    >
                      {done ? <HugeiconsIcon icon={Tick01Icon} size={12} strokeWidth={2} /> : i + 1}
                    </span>
                    {i < STEPS.length - 1 && (
                      <span className={cn("h-0.5 w-4 rounded", i < stepIdx ? "bg-[#5D7052]" : "bg-[#E6DCCD]")} />
                    )}
                  </li>
                );
              })}
            </ol>

            {phase !== "speak" && phase !== "recast" ? (
              <button
                type="button"
                onClick={() => go("speak")}
                className="flex-none whitespace-nowrap text-xs font-bold text-[#5D7052]"
              >
                {t("shortOnTime")}
              </button>
            ) : (
              <span className="w-9 flex-none" />
            )}
          </div>
        )}

        <Card key={phase} className="reveal" shapeIndex={phase === "reward" ? 0 : 1}>
          {phase === "warm" && <WarmRetrieval onDone={() => go("read")} />}
          {phase === "read" && <Reader onDone={() => go("listen")} />}
          {phase === "listen" && <ListeningBlock onDone={() => go("speak")} />}
          {phase === "speak" && <Conversation onComplete={() => go("recast")} />}
          {phase === "recast" && <RecastDiff onDone={() => go("reward")} />}
          {phase === "reward" && (
            <RewardReveal
              wordsLearned={reward.wordsLearned}
              wordsKnownAfter={reward.wordsKnownAfter}
              streakAfter={reward.streakAfter}
              praise={reward.praise}
              milestone={reward.milestone}
              onContinue={() => router.push("/learn")}
            />
          )}
        </Card>
      </Section>
    </div>
  );
}
