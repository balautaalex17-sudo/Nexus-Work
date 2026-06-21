import type { Exam } from "@/lib/exercises/types";

// The single "what should I do next" authority. Pure ranking — the Dashboard
// card, the daily triage, and the study focus all render from this so there is
// ONE answer, not several that can disagree.

export type StudyActionKind = "placement" | "review" | "weak-area" | "momentum";

export interface StudyAction {
  kind: StudyActionKind;
  title: string;
  blurb: string;
  href: string;
  cta: string;
}

export interface StudyFocusInput {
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
export function rankStudyActions(input: StudyFocusInput): StudyAction[] {
  const actions: StudyAction[] = [];

  if (input.dueReviewCount > 0) {
    actions.push({
      kind: "review",
      title: "Review your due mistakes",
      blurb: `You have ${input.dueReviewCount} mistake${
        input.dueReviewCount === 1 ? "" : "s"
      } to review today. Clearing them is the fastest way to improve.`,
      href: "/dashboard/review",
      cta: "Start today's review",
    });
  }

  if (input.weakest) {
    actions.push({
      kind: "weak-area",
      title: `Practise ${input.weakest.partName}`,
      blurb: `Your weakest area is ${input.weakest.partName} (${input.weakest.accuracyPct}%). Get a fresh paper targeting it.`,
      href: `/practice/${input.weakest.exam}/${input.weakest.part}`,
      cta: "Practise this part",
    });
  }

  if (input.totalAttempts === 0) {
    actions.push({
      kind: "placement",
      title: "Build your baseline",
      blurb: "Take the two-minute placement test, or your first paper, so the app can map your level.",
      href: input.hasCefrLevel ? "/practice" : "/placement",
      cta: input.hasCefrLevel ? "Start your first paper" : "Take the placement test",
    });
  }

  actions.push({
    kind: "momentum",
    title: "Keep your momentum",
    blurb: "Take a fresh paper to keep your streak and confidence up.",
    href: "/practice",
    cta: "Start a new paper",
  });

  return actions;
}

/** The single best next action. */
export function topStudyAction(input: StudyFocusInput): StudyAction {
  return rankStudyActions(input)[0];
}
