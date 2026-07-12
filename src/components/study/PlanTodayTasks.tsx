"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { useTranslations } from "next-intl";
import { togglePlanTask } from "@/actions/studyPlan";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import type { CommittedPlanView, PlanTask, PlanTaskKind } from "@/lib/study/planTypes";

// Today's tasks, ticked through. Completion is reconciled server-side (explicit
// tick ∪ real history); here a tick toggles the EXPLICIT completion optimistically.
// Each row links to the real route for that task. Supersedes the orphaned DailyTriage.

function hrefFor(task: PlanTask): string {
  switch (task.target.type) {
    case "review":
      return "/dashboard/review";
    case "drill":
      return `/practice/${task.target.exam}/${task.target.part}`;
    case "theory":
      return "/learn/theory";
    case "mock":
      return "/mock";
    case "paper":
    default:
      return "/practice";
  }
}

export function PlanTodayTasks({ view, today }: { view: CommittedPlanView; today: string }) {
  const t = useTranslations("dashboard.plan");
  const [pending, startTransition] = useTransition();
  const [doneByKind, setDoneByKind] = useState<Partial<Record<PlanTaskKind, boolean>>>(
    Object.fromEntries(view.todayTasks.map((task) => [task.kind, task.done])),
  );

  const toggle = (kind: PlanTaskKind) => {
    const next = !doneByKind[kind];
    setDoneByKind((prev) => ({ ...prev, [kind]: next }));
    startTransition(async () => {
      const result = await togglePlanTask({ date: today, taskKind: kind, done: next });
      if (!result.ok) setDoneByKind((prev) => ({ ...prev, [kind]: !next })); // revert on failure
    });
  };

  const copyFor = (task: PlanTask) => {
    if (task.target.type === "drill") {
      return {
        title: t("task.drill.title", { partName: task.target.partName }),
        detail: t("task.drill.detail", { pct: task.target.accuracyPct }),
      };
    }
    if (task.kind === "review") {
      return { title: t("task.review.title"), detail: t("task.review.detail", { count: view.dueReviewCount }) };
    }
    return { title: t(`task.${task.kind}.title`), detail: t(`task.${task.kind}.detail`) };
  };

  if (view.todayTasks.length === 0) {
    return (
      <Card shapeIndex={2} className="p-6 text-center">
        <p className="font-display text-xl text-[#2C2C24]">{t("todayEmptyTitle")}</p>
        <p className="mt-1 text-sm text-[#676256]">{t("todayEmptyBody")}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {view.todayTasks.map((task) => {
        const done = doneByKind[task.kind] ?? task.done;
        const { title, detail } = copyFor(task);
        return (
          <Card
            key={task.kind}
            shapeIndex={0}
            className={`flex flex-wrap items-center gap-4 p-5 ${done ? "opacity-70" : ""}`}
          >
            <button
              type="button"
              onClick={() => toggle(task.kind)}
              disabled={pending}
              aria-pressed={done}
              aria-label={done ? t("markUndone") : t("markDone")}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                done
                  ? "border-[#5D7052] bg-[#5D7052] text-white"
                  : "border-[#8F5E35] bg-[#FFFCF4] hover:border-[#5D7052]"
              }`}
            >
              {done ? <HugeiconsIcon icon={Tick01Icon} size={18} strokeWidth={2} aria-hidden /> : null}
            </button>
            <div className="min-w-0 flex-1">
              <p className={`font-bold text-[#2C2C24] ${done ? "line-through decoration-[#5D7052]/40" : ""}`}>
                {title}
              </p>
              <p className="text-sm text-[#676256]">{detail}</p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <span className="hidden text-xs font-semibold text-[#6E6A5B] sm:inline">
                {t("estMinutes", { count: task.estMinutes })}
              </span>
              <Link href={hrefFor(task)}>
                <Button variant="outline" size="sm">
                  {t(`task.${task.kind}.cta`)}
                </Button>
              </Link>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
