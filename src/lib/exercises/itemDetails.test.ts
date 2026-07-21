import { describe, expect, it } from "vitest";
import { formatPartLabel } from "./itemDetails";

describe("formatPartLabel", () => {
  it("renders part slugs without exposing their underscores", () => {
    expect(formatPartLabel("speaking_part1")).toBe("Speaking Part 1");
    expect(formatPartLabel("listening_part4")).toBe("Listening Part 4");
    expect(formatPartLabel("writing_part2")).toBe("Writing Part 2");
    expect(formatPartLabel("part1")).toBe("Part 1");
  });
});
