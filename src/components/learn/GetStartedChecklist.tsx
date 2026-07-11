"use client";

import { useEffect, useState } from "react";
import { Check } from "@phosphor-icons/react/dist/ssr";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { getOnboardingProgressAction, type OnboardingProgress } from "@/actions/teaching";

// The self-completing "get started" checklist — derived from REAL events (placement
// done, first saved word, first conversation, reminders on). Checks items off as
// they happen and dismisses itself when fully done.

const ITEMS: { key: keyof OnboardingProgress; label: string }[] = [
  { key: "placement", label: "Tell us your level & interest" },
  { key: "firstSave", label: "Save your first word" },
  { key: "firstConversation", label: "Finish your first conversation" },
  { key: "pushOn", label: "Turn on a daily reminder" },
];

export function GetStartedChecklist() {
  const [progress, setProgress] = useState<OnboardingProgress | null>(null);

  useEffect(() => {
    let cancelled = false;
    getOnboardingProgressAction().then((res) => {
      if (!cancelled && !("error" in res)) setProgress(res.progress);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!progress) return null;
  const doneCount = ITEMS.filter((it) => progress[it.key]).length;
  if (doneCount === ITEMS.length) return null;

  return (
    <Card tone="stone" shapeIndex={2} className="space-y-3">
      <div className="flex items-baseline justify-between">
        <p className="eyebrow">Get started</p>
        <span className="text-xs font-bold text-[#78786C]">
          {doneCount} of {ITEMS.length}
        </span>
      </div>
      <ul className="space-y-2">
        {ITEMS.map((item) => {
          const done = progress[item.key];
          return (
            <li key={item.key} className="flex items-center gap-3">
              <span
                className={cn(
                  "flex h-6 w-6 flex-none items-center justify-center rounded-full border transition-colors",
                  done ? "border-[#5D7052] bg-[#5D7052] text-white" : "border-[#DED8CF] bg-transparent",
                )}
              >
                {done ? <Check size={13} weight="bold" /> : null}
              </span>
              <span
                className={cn(
                  "text-sm",
                  done ? "text-[#A6A192] line-through" : "font-semibold text-[#45403A]",
                )}
              >
                {item.label}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
