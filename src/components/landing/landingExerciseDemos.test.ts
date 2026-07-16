import { describe, expect, it } from "vitest";
import {
  LIVE_MARK_EXERCISES,
  liveMarkViewState,
} from "@/components/landing/liveMarkDemoData";
import {
  JOURNEY_WORD_FORMATION_ITEMS,
  createJourneyDemoState,
  createReducedMotionJourneyState,
} from "@/components/landing/journeyDemoData";

const EXPECTED_LIVE_ANSWERS = {
  "fce-raise-money": { id: "A", label: "raise" },
  "ielts-weekend-hours": { id: "B", label: "FALSE" },
  "toefl-waggle-dance": { id: "C", label: "Where food can be found" },
  "dele-entrego-informe": { id: "D", label: "entregó" },
  "delf-museum-hours": { id: "B", label: "Pour préparer une exposition." },
  "goethe-bus-roadworks": { id: "C", label: "Wegen Bauarbeiten." },
} as const;

const EXPECTED_WORD_FORMATION_ANSWERS = {
  "impress-impressive": "impressive",
  "drama-dramatically": "dramatically",
} as const;

describe("landing exercise demonstrations", () => {
  it("keeps every choice key attached to exactly one visible option", () => {
    for (const exercise of LIVE_MARK_EXERCISES) {
      const expected =
        EXPECTED_LIVE_ANSWERS[exercise.id as keyof typeof EXPECTED_LIVE_ANSWERS];
      const matchingOptions = exercise.options.filter(
        (option) => option.id === exercise.correctOptionId,
      );
      expect(expected, exercise.id).toBeDefined();
      expect(exercise.correctOptionId, exercise.id).toBe(expected.id);
      expect(matchingOptions[0]?.label, exercise.id).toBe(expected.label);
      expect(matchingOptions, exercise.id).toHaveLength(1);
      expect(new Set(exercise.options.map((option) => option.label)).size, exercise.id).toBe(
        exercise.options.length,
      );
      expect(
        new Set(exercise.options.map((option) => option.label.trim().toLocaleLowerCase())).size,
        exercise.id,
      ).toBe(exercise.options.length);
      expect(exercise.inspectOptionId, exercise.id).not.toBe(exercise.correctOptionId);
      expect(exercise.answerFeedback, exercise.id).toContain(exercise.correctOptionId);
    }
  });

  it("selects the configured answer and only marks it after submission", () => {
    for (const exercise of LIVE_MARK_EXERCISES) {
      expect(liveMarkViewState(exercise, "ask").selectedOptionId).toBeNull();
      expect(liveMarkViewState(exercise, "chosen")).toMatchObject({
        selectedOptionId: exercise.correctOptionId,
        marked: false,
      });
      expect(liveMarkViewState(exercise, "marked")).toMatchObject({
        selectedOptionId: exercise.correctOptionId,
        marked: true,
      });
    }
  });

  it("keeps the two demonstrations independent and their prompts distinct", () => {
    const heroPrompts = new Set<string>(
      LIVE_MARK_EXERCISES.map((exercise) => exercise.prompt),
    );
    const journeyPrompts = JOURNEY_WORD_FORMATION_ITEMS.map(
      (item) => `${item.before} [gap]${item.after}`,
    );

    expect(new Set(heroPrompts).size).toBe(LIVE_MARK_EXERCISES.length);
    expect(new Set(journeyPrompts).size).toBe(JOURNEY_WORD_FORMATION_ITEMS.length);
    for (const prompt of journeyPrompts) expect(heroPrompts.has(prompt)).toBe(false);
  });

  it("gives each word-formation item one non-empty answer", () => {
    for (const item of JOURNEY_WORD_FORMATION_ITEMS) {
      const expected =
        EXPECTED_WORD_FORMATION_ANSWERS[
          item.id as keyof typeof EXPECTED_WORD_FORMATION_ANSWERS
        ];
      expect(expected, item.id).toBeDefined();
      expect(item.correctAnswer, item.id).toBe(expected);
      expect(item.correctAnswer.trim(), item.id).not.toBe("");
      expect(item.demoWrongAnswer.trim(), item.id).not.toBe(item.correctAnswer);
      expect(item.marks, item.id).toBe("1 mark");
    }
    expect(JOURNEY_WORD_FORMATION_ITEMS).toHaveLength(2);
  });

  it("resets the journey without retaining an answer or marked state", () => {
    expect(createJourneyDemoState()).toEqual({
      itemIndex: 0,
      answer: "",
      marked: false,
      mistakeFocused: false,
      drillFocused: false,
    });
  });

  it("provides complete calm states without an animated cursor", () => {
    for (const exercise of LIVE_MARK_EXERCISES) {
      expect(liveMarkViewState(exercise, "ask", true)).toMatchObject({
        selectedOptionId: exercise.correctOptionId,
        marked: true,
        cursorVisible: false,
      });
    }
    expect(createReducedMotionJourneyState()).toMatchObject({
      answer: JOURNEY_WORD_FORMATION_ITEMS[0].demoWrongAnswer,
      marked: true,
    });
  });

  it("prevents the legacy reduce-costs mismatch from returning", () => {
    const serialized = JSON.stringify({
      hero: LIVE_MARK_EXERCISES,
      journey: JOURNEY_WORD_FORMATION_ITEMS,
    }).toLowerCase();

    expect(serialized).not.toContain("reduce costs");
    expect(serialized).not.toContain("aims to");
    expect(serialized).not.toContain("aims is followed by the gerund");
  });
});
