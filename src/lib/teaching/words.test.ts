import { describe, expect, it } from "vitest";
import { articleGlossText, firstSentenceByWord } from "./words";

describe("article word contexts", () => {
  it("keeps the first complete sentence for each normalized word", () => {
    const contexts = firstSentenceByWord(
      "La trayectoria artística de Taylor creció.\nLa cantante recuperó sus canciones.",
    );

    expect(contexts.la).toBe("La trayectoria artística de Taylor creció.");
    expect(contexts.trayectoria).toBe("La trayectoria artística de Taylor creció.");
    expect(contexts.cantante).toBe("La cantante recuperó sus canciones.");
  });

  it("normalizes apostrophes to the same key used by reader taps", () => {
    const contexts = firstSentenceByWord("Apple’s exploration continued.");

    expect(contexts["apple's"]).toBe("Apple’s exploration continued.");
  });

  it("uses every structured block that the reader makes tappable", () => {
    const text = articleGlossText(["Legacy paragraph"], [
      { t: "h2", text: "A changing landscape" },
      { t: "p", text: "The first paragraph." },
      { t: "ul", items: ["One consequence", "Another consequence"] },
      { t: "quote", text: "A quoted idea", by: "Speaker" },
    ]);

    expect(text).toBe(
      "A changing landscape\nThe first paragraph.\nOne consequence\nAnother consequence\nA quoted idea",
    );
    expect(text).not.toContain("Legacy paragraph");
    expect(text).not.toContain("Speaker");
  });
});
