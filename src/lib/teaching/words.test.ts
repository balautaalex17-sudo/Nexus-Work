import { describe, expect, it } from "vitest";
import { firstSentenceByWord } from "./words";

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
});
