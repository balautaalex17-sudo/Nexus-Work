import type { Exam, PartId } from "@/lib/exercises/types";
import {
  isWritingPart,
  writingExamSpec,
  type WritingGenre,
  type WritingPartId,
} from "@/lib/exercises/writing";
import { paperTimeSec, partBudgetSec } from "@/lib/mock/timing";
import type {
  CustomTestDefinition,
  MockPaperDefinition,
  MockPaperPart,
  MockTemplate,
} from "@/lib/mock/types";

// Official paper assembly per exam. A "paper" is an ordered set of parts under
// one paper-level countdown (KTD2). The runner dispatches each part by its slug
// (listening_* / writing_* / speaking_* / auto), so `kind` is a label/grouping
// hint, not the dispatch key.

const READING_UOE_PARTS: PartId[] = [
  "part1",
  "part2",
  "part3",
  "part4",
  "part5",
  "part6",
  "part7",
];

const LISTENING_PARTS: PartId[] = [
  "listening_part1",
  "listening_part2",
  "listening_part3",
  "listening_part4",
];

const WRITING_PARTS: WritingPartId[] = ["writing_part1", "writing_part2"];

const SPEAKING_PARTS: PartId[] = [
  "speaking_part1",
  "speaking_part2",
  "speaking_part3",
  "speaking_part4",
];

// Speaking is the live conversational simulator and was built FCE-only
// (CLAUDE.md). Only the full FCE mock includes a speaking paper.
function speakingSupported(exam: Exam): boolean {
  return exam === "FCE";
}

/** The default genre for a writing part: its fixed genre, else the first allowed. */
function resolveGenre(exam: Exam, part: WritingPartId): WritingGenre {
  const spec = writingExamSpec(exam, part);
  return spec.fixedGenre ?? spec.allowedGenres[0];
}

function readingUoePaper(exam: Exam): MockPaperDefinition {
  return {
    id: "reading_uoe",
    label: "Reading & Use of English",
    kind: "auto",
    parts: READING_UOE_PARTS.map((part) => ({ part })),
    timeLimitSec: paperTimeSec(exam, "reading_uoe"),
  };
}

function listeningPaper(exam: Exam): MockPaperDefinition {
  return {
    id: "listening",
    label: "Listening",
    kind: "listening",
    parts: LISTENING_PARTS.map((part) => ({ part })),
    timeLimitSec: paperTimeSec(exam, "listening"),
  };
}

function writingPaper(exam: Exam): MockPaperDefinition {
  return {
    id: "writing",
    label: "Writing",
    kind: "writing",
    parts: WRITING_PARTS.map((part) => ({ part, genre: resolveGenre(exam, part) })),
    timeLimitSec: paperTimeSec(exam, "writing"),
  };
}

function speakingPaper(exam: Exam): MockPaperDefinition {
  return {
    id: "speaking",
    label: "Speaking",
    kind: "speaking",
    parts: SPEAKING_PARTS.map((part) => ({ part })),
    timeLimitSec: paperTimeSec(exam, "speaking"),
  };
}

/** Ordered papers for an official mock template. Throws on "custom". */
export function mockPapers(exam: Exam, template: MockTemplate): MockPaperDefinition[] {
  switch (template) {
    case "reading_uoe":
      return [readingUoePaper(exam)];
    case "listening":
      return [listeningPaper(exam)];
    case "full": {
      const papers = [readingUoePaper(exam), writingPaper(exam), listeningPaper(exam)];
      if (speakingSupported(exam)) papers.push(speakingPaper(exam));
      return papers;
    }
    case "custom":
      throw new Error("Use customTestPaper() to build papers for a custom test.");
  }
}

const DEFAULT_PART_BUDGET_SEC = 8 * 60; // listening/writing parts have no pacing budget

/** A single paper assembled from a saved custom-test definition. */
export function customTestPaper(def: CustomTestDefinition): MockPaperDefinition[] {
  const parts: MockPaperPart[] = def.parts.map((p) =>
    isWritingPart(p.part)
      ? { part: p.part, genre: p.genre ?? resolveGenre(def.exam, p.part as WritingPartId) }
      : { part: p.part },
  );
  const timeLimitSec = parts.reduce(
    (sum, p) => sum + (partBudgetSec(def.exam, p.part) ?? DEFAULT_PART_BUDGET_SEC),
    0,
  );
  return [
    {
      id: "custom",
      label: "Custom test",
      kind: "auto",
      parts,
      timeLimitSec,
    },
  ];
}
