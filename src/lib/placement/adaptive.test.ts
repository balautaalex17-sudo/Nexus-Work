import { describe, expect, it } from "vitest";
import { PLACEMENT_ITEMS, type PlacementItem } from "./bank";
import {
  initAdaptiveState,
  MAX_QUESTIONS,
  MIN_QUESTIONS,
  pickNext,
  recordAnswer,
  scoreAdaptive,
  type AdaptiveState,
  type PlacementQuestion,
} from "./adaptive";
import {
  placementItemsForExam,
  PLACEMENT_LANGUAGE_BY_EXAM,
  placementStartLevelForExam,
} from "./banks";
import type { CefrLevel } from "@/lib/profile/types";
import { EXAM_CODES, type Exam } from "@/lib/exercises/types";
import { examLanguage } from "@/lib/exams/registry";

function run(
  startLevel: CefrLevel,
  seed: number,
  choose: (item: PlacementItem, question: PlacementQuestion, state: AdaptiveState) => string,
) {
  let state = initAdaptiveState("FCE", startLevel, seed);
  while (!state.finished) {
    const question = pickNext(state, PLACEMENT_ITEMS);
    if (!question) break;
    const item = PLACEMENT_ITEMS.find((candidate) => candidate.id === question.id)!;
    state = recordAnswer(state, item, choose(item, question, state), PLACEMENT_ITEMS);
  }
  return { state, result: scoreAdaptive(state) };
}

function wrongAnswer(item: PlacementItem): string {
  return item.options.find((option) => option !== item.answer)!;
}

describe("adaptive placement", () => {
  it("uses at least ten and at most twenty-four questions", () => {
    const top = run("C2", 11, (item) => item.answer);
    const bottom = run("A1", 12, (item) => wrongAnswer(item));
    const long = run("B2", 13, (item) => item.answer);

    expect(top.result.total).toBe(MIN_QUESTIONS);
    expect(bottom.result.total).toBe(MIN_QUESTIONS);
    expect(long.result.total).toBeLessThanOrEqual(MAX_QUESTIONS);
    expect(top.state.finished).toBe(true);
    expect(bottom.state.finished).toBe(true);
  });

  it("requires four of six answers to pass a band", () => {
    let seenAtStart = 0;
    const { state } = run("B2", 21, (item, question) => {
      if (question.level !== "B2") return item.answer;
      seenAtStart += 1;
      return seenAtStart <= 3 ? item.answer : wrongAnswer(item);
    });

    expect(state.answers.slice(0, 6).filter((answer) => answer.correct)).toHaveLength(3);
    expect(state.answers[6]?.level).toBe("B1");
  });

  it("uses twelve questions to bracket a typical level", () => {
    const { result } = run("B2", 31, (item, question) =>
      question.level === "B2" ? item.answer : wrongAnswer(item),
    );

    expect(result.level).toBe("B2");
    expect(result.total).toBe(12);
  });

  it("balances reading and language use within each full band", () => {
    const { state } = run("B2", 41, (item, question) =>
      question.level === "B2" ? item.answer : wrongAnswer(item),
    );

    for (const level of ["B2", "C1"] as const) {
      const band = state.answers.filter((answer) => answer.level === level);
      expect(band.filter((answer) => answer.skill === "reading")).toHaveLength(3);
      expect(band.filter((answer) => answer.skill === "use-of-english")).toHaveLength(3);
    }
  });

  it("keeps a refresh stable while varying retakes", () => {
    const first = pickNext(initAdaptiveState("FCE", "B2", 51), PLACEMENT_ITEMS)!;
    const resumed = pickNext(initAdaptiveState("FCE", "B2", 51), PLACEMENT_ITEMS)!;
    expect(resumed).toEqual(first);

    const variants = new Set(
      Array.from({ length: 16 }, (_, seed) => {
        const question = pickNext(initAdaptiveState("FCE", "B2", seed), PLACEMENT_ITEMS)!;
        return `${question.id}|${question.options.join("|")}`;
      }),
    );
    expect(variants.size).toBeGreaterThan(4);
  });

  it("does not reward always choosing the first visible option", () => {
    const results = Array.from({ length: 32 }, (_, seed) =>
      run("B2", seed, (_item, question) => question.options[0]).result.level,
    );
    const advanced = results.filter((level) => level === "C1" || level === "C2");
    expect(advanced.length).toBeLessThan(8);
  });
});

describe("exam-linked placement banks", () => {
  it.each(EXAM_CODES)("matches the central language registry for %s", (exam: Exam) => {
    expect(PLACEMENT_LANGUAGE_BY_EXAM[exam]).toBe(examLanguage(exam));
  });

  it.each([
    ["DELE_B2", "es-"],
    ["DELF_B2", "fr-"],
    ["DALF_C1", "fr-"],
    ["GOETHE_B2", "de-"],
  ] as const)("routes %s to its target-language bank", (exam, prefix) => {
    const items = placementItemsForExam(exam);
    expect(items).toHaveLength(60);
    expect(items.every((item) => item.id.startsWith(prefix))).toBe(true);
  });

  it("starts CEFR exams near the level the learner is preparing for", () => {
    expect(placementStartLevelForExam("KET")).toBe("A2");
    expect(placementStartLevelForExam("FCE")).toBe("B2");
    expect(placementStartLevelForExam("GOETHE_C1")).toBe("C1");
    expect(placementStartLevelForExam("IELTS_A")).toBe("C1");
    expect(placementStartLevelForExam("TOEFL")).toBe("C1");
  });
});
