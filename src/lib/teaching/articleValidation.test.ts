import { describe, expect, it } from "vitest";
import { articleLevelProfile } from "./articleProfiles";
import { validateArticleDraft } from "./articleValidation";

describe("article draft validation", () => {
  it("rejects short, structurally incomplete drafts with mismatched questions", () => {
    const result = validateArticleDraft(
      {
        title: "A small city plan",
        paragraphs: ["The city has a plan. It will add trees and safe paths for people."],
        blocks: [{ t: "p", text: "The city has a plan. It will add trees and safe paths for people." }],
        questions: [{ question: "What is the plan?", answer: "It adds trees." }],
      },
      articleLevelProfile("B1"),
      "en",
    );
    expect(result.issues.join(" ")).toContain("too short");
    expect(result.issues.join(" ")).toContain("substantive paragraphs");
    expect(result.issues.join(" ")).toContain("comprehension questions");
    expect(result.issues.join(" ")).toContain("conclusion");
  });

  it("detects the wrong requested language", () => {
    const english = Array.from(
      { length: 12 },
      (_, index) => `The project is in the city and it has a clear public goal with local support number ${index}.`,
    ).join(" ");
    const result = validateArticleDraft(
      {
        title: "The city project",
        paragraphs: [english, english, english, english],
        blocks: Array.from({ length: 4 }, () => ({ t: "p" as const, text: english })),
        questions: Array.from({ length: 3 }, (_, index) => ({
          question: `Pregunta ${index}?`,
          answer: "Respuesta completa.",
        })),
      },
      articleLevelProfile("A2"),
      "es",
    );
    expect(result.issues.some((issue) => issue.includes("requested language es"))).toBe(true);
  });

  it("detects repeated full sentences used as padding", () => {
    const repeated = "The city and the local team will explain the complete plan to the public in a clear meeting.";
    const text = Array.from({ length: 35 }, () => repeated).join(" ");
    const result = validateArticleDraft(
      {
        title: "The city plan",
        paragraphs: [text, text, text],
        blocks: Array.from({ length: 3 }, () => ({ t: "p" as const, text })),
        questions: Array.from({ length: 3 }, (_, index) => ({
          question: `What detail is checked in section ${index}?`,
          answer: "The public plan is checked.",
        })),
      },
      articleLevelProfile("A1"),
      "en",
    );
    expect(result.issues).toContain("Article repeats full sentences or padded ideas.");
  });
});
