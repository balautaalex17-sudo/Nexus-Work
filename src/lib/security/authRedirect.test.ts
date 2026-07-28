import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  resolveAuthRedirectOrigin,
  safeAuthRedirectPath,
} from "./authRedirect";

describe("safeAuthRedirectPath", () => {
  it("keeps same-origin application paths", () => {
    expect(safeAuthRedirectPath("/dashboard/mistakes?mode=papers")).toBe(
      "/dashboard/mistakes?mode=papers",
    );
  });

  it.each([
    "https://attacker.example",
    "//attacker.example",
    "/\\attacker.example",
    "/dashboard\\attacker.example",
  ])("rejects external or backslash-normalized paths: %s", (value) => {
    expect(safeAuthRedirectPath(value)).toBe("/dashboard");
  });
});

describe("resolveAuthRedirectOrigin", () => {
  it("ignores a spoofed Origin header in production", () => {
    expect(
      resolveAuthRedirectOrigin({
        nodeEnv: "production",
        vercelEnv: "production",
        requestOrigin: "https://attacker.example",
      }),
    ).toBe("https://nexaswork.com");
  });

  it("uses Vercel's deployment URL for a preview callback", () => {
    expect(
      resolveAuthRedirectOrigin({
        nodeEnv: "production",
        vercelEnv: "preview",
        vercelUrl: "nexus-work-abc-nexuswork.vercel.app",
        requestOrigin: "https://attacker.example",
      }),
    ).toBe("https://nexus-work-abc-nexuswork.vercel.app");
  });

  it("allows a loopback origin only during local development", () => {
    expect(
      resolveAuthRedirectOrigin({
        nodeEnv: "development",
        requestOrigin: "http://127.0.0.1:3000",
      }),
    ).toBe("http://127.0.0.1:3000");
  });

  it("rejects non-Vercel preview hostnames", () => {
    expect(
      resolveAuthRedirectOrigin({
        nodeEnv: "production",
        vercelEnv: "preview",
        vercelUrl: "attacker.example",
      }),
    ).toBe("https://nexaswork.com");
  });
});
