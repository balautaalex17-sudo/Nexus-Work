import { beforeEach, describe, expect, it, vi } from "vitest";

const { createClientMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: createClientMock,
}));

import { consumeAiQuota } from "./rateLimit";

function quotaClient({
  userId = "user-1",
  data = [{ allowed: true, minute_count: 1, day_count: 1, reason: null }],
  error = null,
}: {
  userId?: string | null;
  data?: unknown;
  error?: unknown;
} = {}) {
  return {
    auth: {
      getClaims: vi.fn().mockResolvedValue({
        data: userId ? { claims: { sub: userId } } : null,
      }),
    },
    rpc: vi.fn().mockResolvedValue({ data, error }),
  };
}

describe("consumeAiQuota", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    createClientMock.mockReset();
  });

  it("fails closed immediately when the quota RPC fails", async () => {
    const client = quotaClient({
      data: null,
      error: { message: "database unavailable" },
    });
    createClientMock.mockResolvedValue(client);
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    await expect(consumeAiQuota()).resolves.toEqual({
      allowed: false,
      reason: "quota_check_failed",
    });
  });

  it("does not call the quota RPC for an unauthenticated request", async () => {
    const client = quotaClient({ userId: null });
    createClientMock.mockResolvedValue(client);

    await expect(consumeAiQuota()).resolves.toEqual({
      allowed: false,
      reason: "unauthorized",
    });
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it("allows a request only after a successful quota response", async () => {
    const client = quotaClient();
    createClientMock.mockResolvedValue(client);

    await expect(consumeAiQuota()).resolves.toEqual({
      allowed: true,
      reason: null,
    });
    expect(client.rpc).toHaveBeenCalledWith("consume_ai_quota", {
      p_minute_cap: expect.any(Number),
      p_day_cap: expect.any(Number),
    });
  });
});
