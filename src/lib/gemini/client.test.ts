import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  DEFAULT_GENERATION_MODEL,
  GENERATION_MODEL,
  OpenRouterError,
  OpenRouterTimeoutError,
  OpenRouterTruncatedError,
  LONG_ARTICLE_MODEL,
  chatCompletion,
  chatJson,
  generationModelFor,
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

  it("recovers an incomplete Unicode escape without another provider call", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          choices: [
            {
              finish_reason: "stop",
              message: { content: String.raw`{"city":"B\u00furger"}` },
            },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } },
      ),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(chatJson<{ city: string }>({ prompt: "German JSON" })).resolves.toEqual({
      city: "Burger",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("forwards a minimal reasoning budget without changing the model", async () => {
    const fetchMock = vi.fn(async (_url: string, init?: RequestInit) => {
      void _url;
      void init;
      return new Response(
        JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: "{}" } }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    await chatCompletion({ prompt: "simple article", reasoningEffort: "minimal" });

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.model).toBe("anthropic/claude-haiku-4.5");
    expect(body.reasoning).toEqual({ effort: "minimal", exclude: true });
  });

  it("uses Flash-Lite compatibility settings for generation requests", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => {
      void _url;
      void _init;
      return new Response(
        JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: "{}" } }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    await chatCompletion({
      prompt: "structured exercise",
      model: DEFAULT_GENERATION_MODEL,
      temperature: 0.75,
      topP: 0.9,
    });

    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.model).toBe("google/gemini-3.5-flash-lite:nitro");
    expect(body.temperature).toBeUndefined();
    expect(body.top_p).toBeUndefined();
    expect(body.reasoning).toEqual({ effort: "minimal", exclude: true });
  });
});

describe("generation model routing", () => {
  it("uses one Flash-Lite model for every retry and article path", () => {
    expect(DEFAULT_GENERATION_MODEL).toBe("google/gemini-3.5-flash-lite:nitro");
    expect(generationModelFor(0)).toBe(GENERATION_MODEL);
    expect(generationModelFor(1)).toBe(GENERATION_MODEL);
    expect(LONG_ARTICLE_MODEL).toBe(GENERATION_MODEL);
    expect(longArticleModelFor(0)).toBe(LONG_ARTICLE_MODEL);
    expect(longArticleModelFor(1)).toBe(LONG_ARTICLE_MODEL);
  });
});
