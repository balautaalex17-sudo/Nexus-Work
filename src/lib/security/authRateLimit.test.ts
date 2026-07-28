import { beforeEach, describe, expect, it, vi } from "vitest";

const { createAdminClientMock, headersMock } = vi.hoisted(() => ({
  createAdminClientMock: vi.fn(),
  headersMock: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: headersMock,
}));
vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: createAdminClientMock,
}));

import { consumeAuthQuota } from "./authRateLimit";

function rateLimitAdmin({
  data = [{ allowed: true, minute_count: 1, hour_count: 1, reason: null }],
  error = null,
}: {
  data?: unknown;
  error?: unknown;
} = {}) {
  return {
    rpc: vi.fn().mockResolvedValue({ data, error }),
  };
}

describe("consumeAuthQuota", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    createAdminClientMock.mockReset();
    headersMock.mockReset();
    headersMock.mockResolvedValue(
      new Headers({ "x-forwarded-for": "203.0.113.24" }),
    );
  });

  it("uses the server-only admin client for the quota RPC", async () => {
    const admin = rateLimitAdmin();
    createAdminClientMock.mockReturnValue(admin);

    await expect(consumeAuthQuota()).resolves.toEqual({
      allowed: true,
      reason: null,
    });
    expect(admin.rpc).toHaveBeenCalledWith("consume_auth_quota", {
      p_client_key: expect.stringMatching(/^[a-f0-9]{64}$/),
      p_minute_cap: expect.any(Number),
      p_hour_cap: expect.any(Number),
    });
  });

  it("fails closed when the RPC is unavailable", async () => {
    createAdminClientMock.mockReturnValue(
      rateLimitAdmin({ data: null, error: { message: "database unavailable" } }),
    );

    await expect(consumeAuthQuota()).resolves.toEqual({
      allowed: false,
      reason: "quota_check_failed",
    });
  });

  it("fails closed when no trusted client IP is available", async () => {
    headersMock.mockResolvedValue(new Headers());

    await expect(consumeAuthQuota()).resolves.toEqual({
      allowed: false,
      reason: "quota_check_failed",
    });
    expect(createAdminClientMock).not.toHaveBeenCalled();
  });
});
