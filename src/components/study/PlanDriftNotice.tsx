"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowReloadHorizontalIcon from "@hugeicons/core-free-icons/ArrowReloadHorizontalIcon";
import { recommitStudyPlan } from "@/actions/studyPlan";
import { diagnosticSkillLabels } from "@/lib/diagnostics/skills";
import { Button } from "@/components/ui/Button";
import type { DriftResult } from "@/lib/study/planTypes";

// Shown only when the committed plan has drifted from current diagnostics: the
// front-loaded skill is no longer the weakest. Re-committing archives the old plan
// and regenerates a fresh schedule (R7). Keeps the commitment stable until the
// learner chooses to refocus.

export function PlanDriftNotice({ drift }: { drift: DriftResult }) {
  const t = useTranslations("dashboard.plan");
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  if (!drift.drifted || !drift.committedWeakest || !drift.currentWeakest) return null;

  const refresh = () => {
    setError(null);
    startTransition(async () => {
      const result = await recommitStudyPlan();
      if (!result.ok) {
        setError(result.error ?? t("errorGeneric"));
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl border border-[#8F5E35]/30 bg-[#8F5E35]/10 px-4 py-3">
      <p className="min-w-0 flex-1 text-sm font-semibold text-[#9A6A3D]">
        {t("driftMessage", {
          committed: diagnosticSkillLabels[drift.committedWeakest],
          current: diagnosticSkillLabels[drift.currentWeakest],
        })}
      </p>
      <Button type="button" variant="outline" size="sm" onClick={refresh} disabled={pending}>
        <HugeiconsIcon icon={ArrowReloadHorizontalIcon} size={16} strokeWidth={2} aria-hidden />
        {pending ? t("refreshing") : t("refreshPlan")}
      </Button>
      {error ? <span className="text-sm font-bold text-[#A85448]">{error}</span> : null}
    </div>
  );
}
