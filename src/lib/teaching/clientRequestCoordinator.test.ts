import { describe, expect, it, vi } from "vitest";
import {
  createClientRequestCoordinator,
  emptyFeedRetryDelay,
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

  it("bounds empty-feed publication checks to 30.25 seconds", () => {
    expect([0, 1, 2, 3, 4, 5, 6].map(emptyFeedRetryDelay)).toEqual([
      750,
      1_500,
      3_000,
      5_000,
      8_000,
      12_000,
      null,
    ]);
    expect(emptyFeedRetryDelay(-1)).toBeNull();
  });

  it("starts generation once and treats later empty reads as cache polls", () => {
    expect([-1, 0, 1, 5].map(shouldRequestFeedGeneration)).toEqual([false, true, false, false]);
  });
});
