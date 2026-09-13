import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
    vi.stubEnv("OPENROUTER_API_KEY", "openrouter-test-key");
    vi.stubEnv("GEMINI_API_KEY", "gemini-test-key");
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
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

  it("sends generation directly to Google with its own key and JSON settings", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => {
      void _url;
      void _init;
      return new Response(
        JSON.stringify({ choices: [{ finish_reason: "stop", message: { content: "{}" } }] }),
        { status: 200, headers: { "content-type": "application/json" } },
      );
    });
    vi.stubGlobal("fetch", fetchMock);

    await expect(chatJson({
      prompt: "structured exercise",
      model: DEFAULT_GENERATION_MODEL,
      temperature: 0.75,
      topP: 0.9,
      maxTokens: 2048,
    })).resolves.toEqual({});

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
    );
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toEqual({
      Authorization: "Bearer gemini-test-key",
      "Content-Type": "application/json",
    });
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(body.model).toBe("gemini-3.8-flash");
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.max_tokens).toBe(2048);
    expect(body.temperature).toBeUndefined();
    expect(body.top_p).toBeUndefined();
    expect(body.reasoning).toBeUndefined();
    expect(body.reasoning_effort).toBe("low");
  });

  it("can generate without an OpenRouter key", async () => {
    vi.stubEnv("OPENROUTER_API_KEY", "");
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({
      choices: [{ finish_reason: "stop", message: { content: "ready" } }],
    })));
    vi.stubGlobal("fetch", fetchMock);
    await expect(chatCompletion({ prompt: "hello", model: GENERATION_MODEL })).resolves.toBe("ready");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not fall back to OpenRouter when the Google key is missing", async () => {
    vi.stubEnv("GEMINI_API_KEY", " ");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    await expect(chatCompletion({ prompt: "hello", model: GENERATION_MODEL })).rejects.toThrow(
      "GEMINI_API_KEY is not configured.",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([
    ["GEMINI_API_KEY", GENERATION_MODEL, "<!doctype html>\n<p>private-email-content</p>"],
    ["GEMINI_API_KEY", GENERATION_MODEL, "private-key\r\nextra-header"],
    ["OPENROUTER_API_KEY", "anthropic/claude-haiku-4.5", "private-key with-space"],
  ])("rejects malformed %s without exposing its value or making a request", async (keyName, model, invalidKey) => {
    vi.stubEnv(keyName, invalidKey);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const error = await chatCompletion({ prompt: "hello", model }).catch((value) => value);

    expect(error).toBeInstanceOf(OpenRouterError);
    expect(error.message).toBe(`${keyName} is invalid. Paste only the API key, without spaces or markup.`);
    expect(String(error)).not.toContain("private-");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each([401, 403, 429, 500])("never uses a paid fallback after Google HTTP %s", async (status) => {
    const fetchMock = vi.fn(async () => new Response("secret-provider-detail", { status }));
    vi.stubGlobal("fetch", fetchMock);
    const error = await chatCompletion({ prompt: "hello", model: GENERATION_MODEL }).catch((value) => value);
    expect(error).toBeInstanceOf(OpenRouterError);
    expect(error.status).toBe(status);
    expect(error.message).toContain("Google Gemini");
    expect(error.message).not.toContain("secret-provider-detail");
    if (status === 429) expect(error.message).toContain("request limit");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(
      "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",
      expect.anything(),
    );
  });

  it("keeps grading on OpenRouter with its original request options", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => {
      void _url;
      void _init;
      return new Response(JSON.stringify({ choices: [{ message: { content: "grade" } }] }));
    });
    vi.stubGlobal("fetch", fetchMock);
    await chatCompletion({ prompt: "grade", temperature: 0.2, topP: 0.8 });
    expect(fetchMock.mock.calls[0]?.[0]).toBe("https://openrouter.ai/api/v1/chat/completions");
    expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({ Authorization: "Bearer openrouter-test-key" });
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toMatchObject({
      model: "anthropic/claude-haiku-4.5", temperature: 0.2, top_p: 0.8,
    });
  });

  it("preserves Google's requested reasoning effort and truncation handling", async () => {
    const fetchMock = vi.fn(async (_url: string, _init?: RequestInit) => {
      void _url;
      void _init;
      return new Response(JSON.stringify({
        choices: [{ finish_reason: "length", message: { content: '{"partial":true' } }],
      }));
    });
    vi.stubGlobal("fetch", fetchMock);
    await expect(chatCompletion({
      prompt: "long", model: GENERATION_MODEL, reasoningEffort: "low",
    })).rejects.toThrow("Google Gemini stopped because the output-token limit was reached.");
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)).reasoning_effort).toBe("low");
    await expect(chatCompletion({
      prompt: "long", model: GENERATION_MODEL, allowTruncated: true,
    })).resolves.toBe('{"partial":true');
  });
});

describe("generation model routing", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("uses one direct Gemini model for every retry and article path", () => {
    expect(DEFAULT_GENERATION_MODEL).toBe("gemini-3.8-flash");
    expect(generationModelFor(0)).toBe(GENERATION_MODEL);
    expect(generationModelFor(1)).toBe(GENERATION_MODEL);
    expect(LONG_ARTICLE_MODEL).toBe(GENERATION_MODEL);
    expect(longArticleModelFor(0)).toBe(LONG_ARTICLE_MODEL);
    expect(longArticleModelFor(1)).toBe(LONG_ARTICLE_MODEL);
  });

  it("ignores the old OpenRouter generation override", async () => {
    vi.stubEnv("OPENROUTER_GENERATION_MODEL", "google/gemini-3.5-flash-lite:nitro");
    vi.stubEnv("GEMINI_GENERATION_MODEL", " ");
    vi.resetModules();
    const client = await import("./client");
    expect(client.generationModelFor(0)).toBe("gemini-3.8-flash");
  });

  it("rejects an OpenRouter slug in the new Google override without making a request", async () => {
    vi.stubEnv("GEMINI_GENERATION_MODEL", "google/gemini-3.8-flash");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    vi.resetModules();
    const client = await import("./client");
    await expect(client.chatCompletion({ prompt: "hello", model: client.generationModelFor(0) }))
      .rejects.toThrow("must be a native Gemini model ID");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
