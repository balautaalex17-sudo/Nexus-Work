import type { Exam, PartId } from "@/lib/exercises/types";
import { examEntry } from "@/lib/exams/registry";
import { diagnosticSkillForPart } from "@/lib/diagnostics/skills";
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
//
// Rosters are derived from each exam's registry `supportedParts` (classified by
// diagnosticSkillForPart), so every exam family — Cambridge, IELTS, DELE, DELF,
// TOEFL — assembles the correct paper from its own task slugs. For Cambridge the
// derivation reproduces the historical fixed arrays byte-for-byte (its
// supportedParts are ordered part1..part7, listening_part1..4, writing_part1/2,
// speaking_part1..4), so this is behaviour-preserving for the Cambridge exams.

// The reading paper's parts: reading + Use-of-English slugs, in registry order.
function readingUoeParts(exam: Exam): PartId[] {
  return examEntry(exam).supportedParts.filter((p) => {
    const skill = diagnosticSkillForPart(p);
    return skill === "reading" || skill === "use-of-english";
  });
}

function listeningParts(exam: Exam): PartId[] {
  return examEntry(exam).supportedParts.filter((p) => diagnosticSkillForPart(p) === "listening");
}

function writingParts(exam: Exam): WritingPartId[] {
  return examEntry(exam).supportedParts.filter(isWritingPart);
}

function speakingParts(exam: Exam): PartId[] {
  return examEntry(exam).supportedParts.filter((p) => diagnosticSkillForPart(p) === "speaking");
}

// Speaking is the live conversational simulator and was built FCE-only
// (CLAUDE.md). Only the full FCE mock includes a speaking paper; a live-mic paper
// inside a timed multi-paper sitting is intentionally not run for other exams.
function speakingSupported(exam: Exam): boolean {
  return exam === "FCE";
}

/** The default genre for a writing part: its fixed genre, else the first allowed. */
function resolveGenre(exam: Exam, part: WritingPartId): WritingGenre {
  const spec = writingExamSpec(exam, part);
  return spec.fixedGenre ?? spec.allowedGenres[0];
}

function readingUoePaper(exam: Exam): MockPaperDefinition | null {
  const parts = readingUoeParts(exam);
  if (parts.length === 0) return null;
  // "Reading & Use of English" only when the exam actually has UoE parts
  // (Cambridge). IELTS/DELE/DELF/TOEFL have reading tasks but no UoE.
  const hasUoe = parts.some((p) => diagnosticSkillForPart(p) === "use-of-english");
  return {
    id: "reading_uoe",
    label: hasUoe ? "Reading & Use of English" : "Reading",
    kind: "auto",
    parts: parts.map((part) => ({ part })),
    timeLimitSec: paperTimeSec(exam, "reading_uoe"),
  };
}

function listeningPaper(exam: Exam): MockPaperDefinition | null {
  const parts = listeningParts(exam);
  if (parts.length === 0) return null;
  return {
    id: "listening",
    label: "Listening",
    kind: "listening",
    parts: parts.map((part) => ({ part })),
    timeLimitSec: paperTimeSec(exam, "listening"),
  };
}

function writingPaper(exam: Exam): MockPaperDefinition | null {
  const parts = writingParts(exam);
  if (parts.length === 0) return null;
  return {
    id: "writing",
    label: "Writing",
    kind: "writing",
    parts: parts.map((part) => ({ part, genre: resolveGenre(exam, part) })),
    timeLimitSec: paperTimeSec(exam, "writing"),
  };
}

function speakingPaper(exam: Exam): MockPaperDefinition | null {
  const parts = speakingParts(exam);
  if (parts.length === 0) return null;
  return {
    id: "speaking",
    label: "Speaking",
    kind: "speaking",
    parts: parts.map((part) => ({ part })),
    timeLimitSec: paperTimeSec(exam, "speaking"),
  };
}

/** Ordered papers for an official mock template. Throws on "custom". */
export function mockPapers(exam: Exam, template: MockTemplate): MockPaperDefinition[] {
  switch (template) {
    case "reading_uoe":
      return [readingUoePaper(exam)].filter((p): p is MockPaperDefinition => p !== null);
    case "listening":
      return [listeningPaper(exam)].filter((p): p is MockPaperDefinition => p !== null);
    case "writing":
      return [writingPaper(exam)].filter((p): p is MockPaperDefinition => p !== null);
    case "full": {
      const papers = [readingUoePaper(exam), writingPaper(exam), listeningPaper(exam)];
      if (speakingSupported(exam)) papers.push(speakingPaper(exam));
      return papers.filter((p): p is MockPaperDefinition => p !== null);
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
      // Generated teacher drafts carry an explicit requested duration. Legacy
      // custom tests keep the established per-part estimate above.
      timeLimitSec: def.draft?.settings.durationMinutes
        ? def.draft.settings.durationMinutes * 60
        : timeLimitSec,
    },
  ];
}
