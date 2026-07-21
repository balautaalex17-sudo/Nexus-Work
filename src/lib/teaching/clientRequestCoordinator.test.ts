import { describe, expect, it, vi } from "vitest";
import {
  createClientRequestCoordinator,
  createFeedGenerationRequestTracker,
  EMPTY_FEED_RETRY_DELAYS_MS,
  emptyFeedRetryDelay,
  isEmptyFeedTakingLonger,
  shouldRequestFeedGeneration,
} from "./clientRequestCoordinator";

describe("createClientRequestCoordinator", () => {
  it("shares one in-flight request for duplicate switch keys", async () => {
    const coordinator = createClientRequestCoordinator<string>();
    let release!: (value: string) => void;
    const pending = new Promise<string>((resolve) => {
      release = resolve;
    });
    const load = vi.fn(() => pending);

    const first = coordinator.request("de|C2", load);
    const duplicate = coordinator.request("de|C2", load);

    expect(first).toBe(duplicate);
    expect(load).toHaveBeenCalledTimes(1);
    expect(coordinator.has("de|C2")).toBe(true);

    release("published bundle");
    await expect(duplicate).resolves.toBe("published bundle");
    expect(coordinator.has("de|C2")).toBe(false);
  });

  it("clears failures so a manual retry can start safely", async () => {
    const coordinator = createClientRequestCoordinator<string>();
    const load = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new Error("network timeout"))
      .mockResolvedValueOnce("retry bundle");

    await expect(coordinator.request("en|C1", load)).rejects.toThrow("network timeout");
    await expect(coordinator.request("en|C1", load)).resolves.toBe("retry bundle");
    expect(load).toHaveBeenCalledTimes(2);
  });

  it("checks quickly for the first minute, then keeps watching every 15 seconds", () => {
    expect([0, 1, 2, 3, 4, 5].map(emptyFeedRetryDelay)).toEqual([
      500,
      750,
      1_000,
      1_500,
      2_000,
      2_500,
    ]);
    expect(emptyFeedRetryDelay(EMPTY_FEED_RETRY_DELAYS_MS.length)).toBe(15_000);
    expect(emptyFeedRetryDelay(EMPTY_FEED_RETRY_DELAYS_MS.length + 20)).toBe(15_000);
    expect(emptyFeedRetryDelay(-1)).toBeNull();
    expect(isEmptyFeedTakingLonger(EMPTY_FEED_RETRY_DELAYS_MS.length - 1)).toBe(false);
    expect(isEmptyFeedTakingLonger(EMPTY_FEED_RETRY_DELAYS_MS.length)).toBe(true);
  });

  it("starts generation once and treats later empty reads as cache polls", () => {
    expect([-1, 0, 1, 5].map(shouldRequestFeedGeneration)).toEqual([false, true, false, false]);
  });

  it("does not restart the same generation after a language or level round trip", () => {
    const tracker = createFeedGenerationRequestTracker();

    expect(tracker.start("fr|C2|health")).toBe(true);
    expect(tracker.start("en|C2|health")).toBe(true);
    expect(tracker.start("fr|C2|health")).toBe(false);

    tracker.clear("fr|C2|health");
    expect(tracker.start("fr|C2|health")).toBe(true);
  });
});
