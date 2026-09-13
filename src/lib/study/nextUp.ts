import type { Exam } from "@/lib/exercises/types";

// The single "what should I do next" authority. Pure ranking — the Dashboard
// card, the daily triage, and the study focus all render from this so there is
// ONE answer, not several that can disagree.

export type StudyActionKind = "placement" | "review" | "weak-area" | "momentum";

// Minimal translator shape (compatible with next-intl's t) so this pure module
// stays framework-agnostic. The server action passes a `dashboard`-scoped t.
export type Translate = (key: string, values?: Record<string, string | number>) => string;

export interface StudyAction {
  kind: StudyActionKind;
  title: string;
  blurb: string;
  href: string;
  cta: string;
}

export interface StudyFocusInput {
  targetExam: Exam;
  totalAttempts: number;
  dueReviewCount: number;
  hasCefrLevel: boolean;
  weakest: { exam: Exam; part: string; partName: string; accuracyPct: number } | null;
}

/**
 * Ranked actions, best-first. The first entry is the primary recommendation.
 * "Practise your weakest part" links to the practice route for that exam+part,
 * which generates a FRESH exercise (the route already excludes recent topics),
 * satisfying the roadmap's "weakness-targeted drill (not a repeat)".
 */
export function rankStudyActions(input: StudyFocusInput, t: Translate): StudyAction[] {
  const actions: StudyAction[] = [];

  if (input.dueReviewCount > 0) {
    actions.push({
      kind: "review",
      title: t("studyActions.review.title"),
      blurb: t("studyActions.review.blurb", { count: input.dueReviewCount }),
      href: `/dashboard/review?exam=${input.targetExam}`,
      cta: t("studyActions.review.cta"),
    });
  }

  if (input.weakest) {
    actions.push({
      kind: "weak-area",
      title: t("studyActions.weakArea.title", { partName: input.weakest.partName }),
      blurb: t("studyActions.weakArea.blurb", {
        partName: input.weakest.partName,
        pct: input.weakest.accuracyPct,
      }),
      href: `/practice/${input.weakest.exam}/${input.weakest.part}`,
      cta: t("studyActions.weakArea.cta"),
    });
  }

  if (input.totalAttempts === 0) {
    actions.push({
      kind: "placement",
      title: t("studyActions.placement.title"),
      blurb: t("studyActions.placement.blurb"),
      href: input.hasCefrLevel ? "/practice" : `/placement?exam=${input.targetExam}`,
      cta: input.hasCefrLevel
        ? t("studyActions.placement.ctaFirstPaper")
        : t("studyActions.placement.ctaPlacement"),
    });
  }

  actions.push({
    kind: "momentum",
    title: t("studyActions.momentum.title"),
    blurb: t("studyActions.momentum.blurb"),
    href: "/practice",
    cta: t("studyActions.momentum.cta"),
  });

  return actions;
}

/** The single best next action. */
export function topStudyAction(input: StudyFocusInput, t: Translate): StudyAction {
  return rankStudyActions(input, t)[0];
}
