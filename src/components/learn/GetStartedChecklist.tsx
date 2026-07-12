"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/utils";
import { getOnboardingProgressAction, type OnboardingProgress } from "@/actions/teaching";

// The self-completing "get started" checklist — derived from REAL events (placement
// done, first saved word, first conversation, reminders on). Checks items off as
// they happen and dismisses itself when fully done.

const ITEMS: { key: keyof OnboardingProgress; labelKey: string }[] = [
  { key: "placement", labelKey: "checklist.placement" },
  { key: "firstSave", labelKey: "checklist.firstSave" },
  { key: "firstConversation", labelKey: "checklist.firstConversation" },
  { key: "pushOn", labelKey: "checklist.pushOn" },
];

export function GetStartedChecklist() {
  const t = useTranslations("learn");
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
        <p className="eyebrow">{t("checklist.eyebrow")}</p>
        <span className="text-xs font-bold text-[#676256]">
          {t("checklist.progress", { done: doneCount, total: ITEMS.length })}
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
                {done ? <HugeiconsIcon icon={Tick01Icon} size={13} strokeWidth={2} /> : null}
              </span>
              <span
                className={cn(
                  "text-sm",
                  done ? "text-[#6E6A5B] line-through" : "font-semibold text-[#45403A]",
                )}
              >
                {t(item.labelKey)}
              </span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
