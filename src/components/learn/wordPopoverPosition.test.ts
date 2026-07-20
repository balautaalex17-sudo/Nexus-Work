import { describe, expect, it } from "vitest";
import { wordPopoverPosition } from "@/components/learn/wordPopoverPosition";

const panel = { width: 352, height: 320 };
const viewport = { width: 1440, height: 900 };

describe("wordPopoverPosition", () => {
  it("opens to the right of the selected word when space allows", () => {
    expect(
      wordPopoverPosition(
        { top: 360, right: 630, left: 570, width: 60, height: 30 },
        panel,
        viewport,
      ),
    ).toEqual({ left: 642, top: 215, side: "right" });
  });

  it("flips to the left near the right viewport edge", () => {
    expect(
      wordPopoverPosition(
        { top: 360, right: 1390, left: 1330, width: 60, height: 30 },
        panel,
        viewport,
      ),
    ).toEqual({ left: 966, top: 215, side: "left" });
  });

  it("clamps inside a narrow viewport when neither side fits", () => {
    expect(
      wordPopoverPosition(
        { top: 710, right: 550, left: 350, width: 200, height: 28 },
        panel,
        { width: 900, height: 760 },
      ),
    ).toEqual({ left: 274, top: 424, side: "over" });
  });
});
