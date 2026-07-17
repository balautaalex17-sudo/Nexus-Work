import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  OpenRouterError,
  OpenRouterTimeoutError,
  OpenRouterTruncatedError,
  LONG_ARTICLE_MODEL,
  chatCompletion,
  chatJson,
  longArticleModelFor,
} from "./client";

describe("chatCompletion terminal provider failures", () => {
  beforeEach(() => {
    process.env.OPENROUTER_API_KEY = "test-key";
    vi.restoreAllMocks();
  });

  it("turns a provider deadline into a named timeout error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn((_url: string, init?: RequestInit) =>
        new Promise((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
        }),
      ),
    );

    await expect(chatCompletion({ prompt: "slow", timeoutMs: 5 })).rejects.toBeInstanceOf(
      OpenRouterTimeoutError,
    );
  });

  it("rejects output that stopped at the token limit", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [{ finish_reason: "length", message: { content: '{"partial":true' } }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    await expect(chatCompletion({ prompt: "long" })).rejects.toBeInstanceOf(
      OpenRouterTruncatedError,
    );
  });

  it("turns invalid structured output into a retryable provider error", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        new Response(
          JSON.stringify({
            choices: [{ finish_reason: "stop", message: { content: '{"broken":' } }],
          }),
          { status: 200, headers: { "content-type": "application/json" } },
        ),
      ),
    );

    await expect(chatJson({ prompt: "structured" })).rejects.toBeInstanceOf(OpenRouterError);
  });
});

describe("long article model routing", () => {
  it("uses the Nitro model only for the first zero-based provider attempt", () => {
    expect(longArticleModelFor(0)).toBe(LONG_ARTICLE_MODEL);
    expect(longArticleModelFor(1)).toBeUndefined();
  });
});
