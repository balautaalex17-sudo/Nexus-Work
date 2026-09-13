"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import ArrowRight01Icon from "@hugeicons/core-free-icons/ArrowRight01Icon";
import Tick01Icon from "@hugeicons/core-free-icons/Tick01Icon";
import { useTranslations } from "next-intl";
import { togglePlanTask } from "@/actions/studyPlan";
import { Button } from "@/components/ui/Button";
import type { CommittedPlanView, PlanTask, PlanTaskKind } from "@/lib/study/planTypes";

// Today's tasks, ticked through. Completion is reconciled server-side (explicit
// tick ∪ real history); here a tick toggles the EXPLICIT completion optimistically.
// Each row links to the real route for that task. Supersedes the orphaned DailyTriage.

function hrefFor(task: PlanTask, exam: CommittedPlanView["exam"]): string {
  switch (task.target.type) {
    case "review":
      return `/dashboard/review?exam=${exam}`;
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
      <div className="rounded-2xl bg-[#EEF2EB] p-6 text-center">
        <p className="font-display text-xl text-[#2C2C24]">{t("todayEmptyTitle")}</p>
        <p className="mt-1 text-sm text-[#676256]">{t("todayEmptyBody")}</p>
      </div>
    );
  }

  const orderedTasks = [...view.todayTasks].sort((a, b) => {
    const aDone = doneByKind[a.kind] ?? a.done;
    const bDone = doneByKind[b.kind] ?? b.done;
    return Number(aDone) - Number(bDone);
  });
  const primaryTask = orderedTasks.find((task) => !(doneByKind[task.kind] ?? task.done));

  return (
    <div className="overflow-hidden rounded-2xl border border-[#DED8CF] bg-[#FEFEFA]">
      {orderedTasks.map((task) => {
        const done = doneByKind[task.kind] ?? task.done;
        const isPrimary = primaryTask?.kind === task.kind;
        const { title, detail } = copyFor(task);

        if (isPrimary) {
          return (
            <section key={task.kind} className="bg-[#EEF2EB] p-5 md:p-6" aria-label={title}>
              <div className="md:flex md:items-center md:justify-between md:gap-8">
                <div className="flex items-start gap-4">
                  <button
                    type="button"
                    onClick={() => toggle(task.kind)}
                    disabled={pending}
                    aria-pressed={done}
                    aria-label={done ? t("markUndone") : t("markDone")}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#5D7052] bg-[#FEFEFA] text-[#5D7052] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2"
                  >
                    {done ? <HugeiconsIcon icon={Tick01Icon} size={18} strokeWidth={2} aria-hidden /> : null}
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="mb-1 font-display text-xl font-bold leading-tight text-[#2C2C24] md:text-2xl">
                      {title}
                    </p>
                    <p className="mb-0 text-sm leading-relaxed text-[#4A4A40]">{detail}</p>
                    <p className="mt-2 mb-0 text-sm font-bold text-[#5D7052]">
                      {t("estMinutes", { count: task.estMinutes })}
                    </p>
                  </div>
                </div>
                <Link href={hrefFor(task, view.exam)} className="mt-5 block sm:ml-[3.75rem] sm:inline-block md:mt-0 md:ml-0 md:shrink-0">
                  <Button className="w-full sm:w-auto" size="sm">
                    {t(`task.${task.kind}.cta`)}
                    <HugeiconsIcon icon={ArrowRight01Icon} size={17} strokeWidth={2} aria-hidden />
                  </Button>
                </Link>
              </div>
            </section>
          );
        }

        return (
          <div
            key={task.kind}
            className={`flex items-center gap-3 border-t border-[#DED8CF] px-4 py-3.5 sm:px-5 ${
              done ? "bg-[#F7F5F1] text-[#676256]" : ""
            }`}
          >
            <button
              type="button"
              onClick={() => toggle(task.kind)}
              disabled={pending}
              aria-pressed={done}
              aria-label={done ? t("markUndone") : t("markDone")}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5D7052] focus-visible:ring-offset-2 ${
                done
                  ? "border-[#5D7052] bg-[#5D7052] text-white"
                  : "border-[#8F5E35] bg-[#FFFCF4] hover:border-[#5D7052]"
              }`}
            >
              {done ? <HugeiconsIcon icon={Tick01Icon} size={18} strokeWidth={2} aria-hidden /> : null}
            </button>
            <div className="min-w-0 flex-1">
              <p className={`mb-0 font-bold ${done ? "line-through decoration-[#5D7052]/40" : "text-[#2C2C24]"}`}>
                {title}
              </p>
              <p className="mb-0 hidden text-sm text-[#676256] sm:block">{detail}</p>
            </div>
            {!done ? (
              <div className="flex shrink-0 items-center gap-2">
                <span className="hidden text-xs font-semibold text-[#676256] sm:inline">
                {t("estMinutes", { count: task.estMinutes })}
                </span>
                <Link
                  href={hrefFor(task, view.exam)}
                  className="inline-flex min-h-11 items-center gap-1 px-2 text-sm font-bold text-[#5D7052]"
                >
                  {t(`task.${task.kind}.cta`)}
                  <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={2} aria-hidden />
                </Link>
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
