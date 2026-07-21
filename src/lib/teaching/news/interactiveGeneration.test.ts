import { describe, expect, it, vi } from "vitest";
import {
  INTERACTIVE_FEED_RETRY_DELAY_MS,
  runInteractiveFeedGeneration,
} from "./interactiveGeneration";

describe("runInteractiveFeedGeneration", () => {
  it("returns immediately when the first generation succeeds", async () => {
    const generate = vi.fn().mockResolvedValue(["story"]);
    const pause = vi.fn().mockResolvedValue(undefined);

    await expect(runInteractiveFeedGeneration(generate, pause)).resolves.toEqual(["story"]);
    expect(generate).toHaveBeenCalledTimes(1);
    expect(pause).not.toHaveBeenCalled();
  });

  it("retries one transient empty result under the same request", async () => {
    const generate = vi.fn().mockResolvedValueOnce([]).mockResolvedValueOnce(["story"]);
    const pause = vi.fn().mockResolvedValue(undefined);

    await expect(runInteractiveFeedGeneration(generate, pause)).resolves.toEqual(["story"]);
    expect(generate).toHaveBeenCalledTimes(2);
    expect(pause).toHaveBeenCalledWith(INTERACTIVE_FEED_RETRY_DELAY_MS);
  });

  it("retries one transient exception and surfaces a repeated failure", async () => {
    const generate = vi
      .fn()
      .mockRejectedValueOnce(new Error("temporary"))
      .mockRejectedValueOnce(new Error("still broken"));

    await expect(runInteractiveFeedGeneration(generate, vi.fn())).rejects.toThrow("still broken");
    expect(generate).toHaveBeenCalledTimes(2);
  });
});
