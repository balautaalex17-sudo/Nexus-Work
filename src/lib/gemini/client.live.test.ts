import { loadEnvFile } from "node:process";
import { expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));

// Opt-in only: one small Google API request, no database or OpenRouter calls.
// Run with RUN_LIVE_GEMINI_SMOKE=1 after verifying the key's project is Free Tier.
it.skipIf(process.env.RUN_LIVE_GEMINI_SMOKE !== "1")(
  "Gemini 3.8 Flash returns valid structured output through the real client",
  async () => {
    if (!process.env.GEMINI_API_KEY) loadEnvFile(".env.local");
    const realFetch = globalThis.fetch;
    const requestSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (...args) => {
      const response = await realFetch(...args);
      if (!response.ok) {
        type ErrorBody = { error?: { message?: string; status?: string } };
        const data = await response.clone().json() as ErrorBody | ErrorBody[];
        const error = (Array.isArray(data) ? data[0] : data)?.error;
        console.error("Google smoke-test rejection", {
          status: error?.status ?? response.status,
          message: error?.message?.replaceAll(process.env.GEMINI_API_KEY ?? "", "[redacted]"),
        });
      }
      return response;
    });
    try {
      const { chatJson, DEFAULT_GENERATION_MODEL } = await import("./client");
      const result = await chatJson({
        model: DEFAULT_GENERATION_MODEL,
        prompt: 'Return only this JSON object: {"status":"ok"}.',
        maxTokens: 1024,
        // Exercise the translation from legacy callers' minimal to 3.8's low.
        reasoningEffort: "minimal",
        timeoutMs: 20_000,
      });
      expect(z.object({ status: z.literal("ok") }).parse(result)).toEqual({ status: "ok" });
    } finally {
      requestSpy.mockRestore();
    }
  },
  25_000,
);
