import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Exam } from "@/lib/exercises/types";
import type { MistakeRow } from "@/actions/history";

vi.mock("next-intl/server", () => ({ getTranslations: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({ createClient: vi.fn() }));
vi.mock("@/actions/diagnostics", () => ({
  getDiagnostics: vi.fn(),
  resolveViewedExam: vi.fn(),
}));
vi.mock("@/actions/history", () => ({ getMistakeLog: vi.fn() }));
vi.mock("@/lib/exercises/aiClassify", () => ({
  classifyMistakePatterns: vi.fn(),
  summarizeWeek: vi.fn(),
}));

import { getReviewQueue } from "./study";
import { getMistakeLog } from "@/actions/history";
import { resolveViewedExam } from "@/actions/diagnostics";
import { rankStudyActions } from "@/lib/study/nextUp";

function mistake(exam: Exam, index: number): MistakeRow {
  return {
    attemptId: `${exam}-attempt`,
    exam,
    part: "placement",
    partName: "Placement test",
    title: `${exam} placement test`,
    topic: "General",
    created_at: exam === "DELF_A1" ? "2026-01-01T00:00:00Z" : "2026-02-01T00:00:00Z",
    itemKey: `q${index}`,
    questionNumber: index,
    prompt: exam === "DELF_A1" ? "Choisissez la bonne réponse." : "Choose the correct answer.",
    userAnswer: "wrong",
    correctAnswer: "right",
    source: "placement",
  };
}

describe("exam-scoped daily review", () => {
  let rows: MistakeRow[];

  beforeEach(() => {
    vi.clearAllMocks();
    // Older French mistakes must not displace English items from the daily cap.
    rows = [
      mistake("DELF_A1", 1),
      mistake("DELF_A1", 2),
      ...Array.from({ length: 14 }, (_, i) => mistake("FCE", i + 1)),
    ];
    vi.mocked(resolveViewedExam).mockImplementation(async (exam) => exam ?? "FCE");
    vi.mocked(getMistakeLog).mockImplementation(async (_limit, exam) =>
      rows.filter((row) => !exam || row.exam === exam),
    );
  });

  it("opens the selected dashboard exam even when the saved target is English", async () => {
    const action = rankStudyActions(
      { targetExam: "DELF_A1", totalAttempts: 1, dueReviewCount: 2, hasCefrLevel: true, weakest: null },
      (key) => key,
    )[0];
    const exam = new URL(action.href, "https://example.test").searchParams.get("exam") as Exam;
    const queue = await getReviewQueue(exam);

    expect(action.kind).toBe("review");
    expect(getMistakeLog).toHaveBeenCalledWith(200, "DELF_A1");
    expect(queue.map((row) => row.exam)).toEqual(["DELF_A1", "DELF_A1"]);
  });

  it("uses the saved exam for legacy review links and scopes before the cap", async () => {
    const queue = await getReviewQueue();

    expect(resolveViewedExam).toHaveBeenCalledWith(undefined);
    expect(getMistakeLog).toHaveBeenCalledWith(200, "FCE");
    expect(queue).toHaveLength(12);
    expect(queue.every((row) => row.exam === "FCE")).toBe(true);
  });

  it("does not refill a completed English queue with French mistakes", async () => {
    rows = rows.map((row) => row.exam === "FCE" ? { ...row, resolved: true } : row);

    expect(await getReviewQueue("FCE")).toEqual([]);
    expect(await getReviewQueue("DELF_A1")).toHaveLength(2);
  });

  it("validates unknown exam input before resolving the default", async () => {
    const queue = await getReviewQueue("unknown" as Exam);

    expect(resolveViewedExam).toHaveBeenCalledWith(undefined);
    expect(queue.every((row) => row.exam === "FCE")).toBe(true);
  });

  it.each(["DELE_B1", "GOETHE_B1"] as const)("keeps %s reviews scoped too", async (exam) => {
    rows.push(mistake(exam, 1));

    expect((await getReviewQueue(exam)).map((row) => row.exam)).toEqual([exam]);
  });
});
