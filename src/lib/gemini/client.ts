import "server-only";
import { CountedSemaphore, SemaphoreRejection } from "@/lib/security/semaphore";

// Default evaluation model (grading, judging, classification). OpenRouter slug;
// override per-env with OPENROUTER_MODEL. Generation uses Google's API directly.
export const MODEL_NAME = "anthropic/claude-haiku-4.5";

// One text-generation model for exercises, listening/speaking seeds, articles,
// retries, and revisions. Use a native Gemini model ID, without OpenRouter's
// `google/` prefix or routing suffix. Judges and graders keep separate models.
export const DEFAULT_GENERATION_MODEL = "gemini-3.8-flash";
export const GENERATION_MODEL =
  process.env.GEMINI_GENERATION_MODEL?.trim() || DEFAULT_GENERATION_MODEL;

// Retries keep the same model. The prompt becomes stricter on each retry, while
// staying on Google's API avoids a hidden paid-provider fallback.
export function generationModelFor(attempt: number): string {
  void attempt;
  return GENERATION_MODEL;
}

// Compatibility alias for the article workflow. Long and standard content now
// share the same generation router instead of drifting across model versions.
export const LONG_ARTICLE_MODEL = GENERATION_MODEL;

export function longArticleModelFor(attempt: number): string {
  void attempt;
  return LONG_ARTICLE_MODEL;
}

const GEMINI_35_FLASH_LITE_ID = "google/gemini-3.5-flash-lite";

function isGemini35FlashLite(model: string): boolean {
  return model === GEMINI_35_FLASH_LITE_ID || model.startsWith(`${GEMINI_35_FLASH_LITE_ID}:`);
}

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";

export interface ChatRequest {
  prompt: string;
  model?: string;
  json?: boolean;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  reasoningEffort?: "minimal" | "low" | "medium" | "high";
  /** Return a non-empty truncated prefix so a caller with its own safe parser
   * can salvage partial work. Defaults to false for atomic JSON contracts. */
  allowTruncated?: boolean;
  signal?: AbortSignal;
  /** Hard provider deadline. It starts after this process acquires an AI slot. */
  timeoutMs?: number;
  trace?: { correlationId: string; stage: string };
}

const DEFAULT_MAX_TOKENS = (() => {
  const raw = Number(process.env.OPENROUTER_MAX_TOKENS);
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 4096;
})();

export class OpenRouterError extends Error {
  constructor(message: string, public readonly status?: number) {
    super(message);
    this.name = "OpenRouterError";
  }
}

export class OpenRouterTimeoutError extends OpenRouterError {
  constructor(public readonly timeoutMs: number, provider = "OpenRouter") {
    super(`${provider} did not finish within ${Math.round(timeoutMs / 1000)} seconds.`, 504);
    this.name = "OpenRouterTimeoutError";
  }
}

export class OpenRouterTruncatedError extends OpenRouterError {
  constructor(provider = "OpenRouter") {
    super(`${provider} stopped because the output-token limit was reached.`, 422);
    this.name = "OpenRouterTruncatedError";
  }
}

// ---- AI backpressure -------------------------------------------------------
// Bounds how many AI provider calls this server instance runs at once. Under
// load, excess requests wait briefly in a small FIFO queue and beyond that get
// a clean AiBusyError instead of piling onto the event loop until the process
// dies (the 2026-07-12 load-test failure mode: no HTTP errors, just latency
// collapse then a memory crash-restart). Per-warm-instance by design.
function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && Number.isInteger(n) && n > 0 ? n : fallback;
}

const AI_SEMAPHORE = new CountedSemaphore({
  maxConcurrent: parsePositiveInt(process.env.AI_MAX_CONCURRENT, 6),
  maxQueue: parsePositiveInt(process.env.AI_MAX_QUEUE, 12),
  maxWaitMs: parsePositiveInt(process.env.AI_QUEUE_WAIT_MS, 2_000),
});

// Extends OpenRouterError so every existing `instanceof OpenRouterError`
// branch and `.message` surface in the actions handles it with no changes.
export class AiBusyError extends OpenRouterError {
  constructor() {
    super("The AI is handling a lot of requests right now — please try again in a few seconds.", 503);
    this.name = "AiBusyError";
  }
}

/** Run an AI provider call inside the shared backpressure semaphore. */
export async function withAiSlot<T>(fn: () => Promise<T>): Promise<T> {
  let release: () => void;
  try {
    release = await AI_SEMAPHORE.acquire();
  } catch (error) {
    if (error instanceof SemaphoreRejection) throw new AiBusyError();
    throw error;
  }
  try {
    return await fn();
  } finally {
    release();
  }
}

export async function chatCompletion({
  prompt,
  model = process.env.OPENROUTER_MODEL ?? MODEL_NAME,
  json = false,
  temperature,
  topP,
  maxTokens,
  reasoningEffort,
  allowTruncated = false,
  signal,
  timeoutMs = 90_000,
  trace,
}: ChatRequest): Promise<string> {
  // Keep the historical error classes so existing action recovery still works.
  // A bad generation override must fail here, never route to a paid provider.
  const directGemini = model === GENERATION_MODEL || model.startsWith("gemini-");
  const provider = directGemini ? "Google Gemini" : "OpenRouter";
  if (directGemini && !/^gemini-[a-z0-9.-]+$/.test(model)) {
    throw new OpenRouterError("GEMINI_GENERATION_MODEL must be a native Gemini model ID.", 400);
  }
  const keyName = directGemini ? "GEMINI_API_KEY" : "OPENROUTER_API_KEY";
  const apiKey = process.env[keyName]?.trim();
  if (!apiKey) {
    throw new OpenRouterError(`${keyName} is not configured.`);
  }
  // Validate before fetch: invalid header values can be included verbatim in
  // the runtime's TypeError, exposing a mistakenly pasted secret in logs.
  if (!/^[A-Za-z0-9._-]+$/.test(apiKey)) {
    throw new OpenRouterError(`${keyName} is invalid. Paste only the API key, without spaces or markup.`);
  }

  const queuedAt = Date.now();
  return withAiSlot(async () => {
    const requestStartedAt = Date.now();
    const body: Record<string, unknown> = {
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: maxTokens ?? DEFAULT_MAX_TOKENS,
    };
    if (json) body.response_format = { type: "json_object" };

    // Google's generation path uses the model's default sampling. OpenRouter's
    // legacy Flash-Lite requests also omit their deprecated sampling controls.
    const flashLite = isGemini35FlashLite(model);
    if (!directGemini && !flashLite && temperature !== undefined) body.temperature = temperature;
    if (!directGemini && !flashLite && topP !== undefined) body.top_p = topP;

    const effectiveReasoningEffort = reasoningEffort ?? (directGemini || flashLite ? "minimal" : undefined);
    if (directGemini) {
      // 3.8 rejects Flash-Lite's `minimal` level. Keep callers' low-latency
      // intent using its lowest supported level instead of returning HTTP 400.
      const needsLowMinimum = model === "gemini-3.8-flash" || model === "gemini-flash-latest";
      body.reasoning_effort = needsLowMinimum && effectiveReasoningEffort === "minimal"
        ? "low"
        : effectiveReasoningEffort;
    } else if (effectiveReasoningEffort) {
      body.reasoning = { effort: effectiveReasoningEffort, exclude: true };
    }

    const referer = process.env.OPENROUTER_REFERER ?? "http://localhost:3000";
    if (trace) {
      console.info("[ai-stage]", {
        ...trace,
        event: "model_request",
        provider,
        model,
        promptChars: prompt.length,
        maxTokens: maxTokens ?? DEFAULT_MAX_TOKENS,
        queueMs: requestStartedAt - queuedAt,
      });
    }

    const controller = new AbortController();
    let timedOut = false;
    const abortFromCaller = () => controller.abort(signal?.reason);
    if (signal?.aborted) abortFromCaller();
    else signal?.addEventListener("abort", abortFromCaller, { once: true });
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, Math.max(1, timeoutMs));

    let response: Response;
    try {
      response = await fetch(directGemini ? GEMINI_URL : OPENROUTER_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          ...(!directGemini ? { "HTTP-Referer": referer, "X-Title": "Nexas Work" } : {}),
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } catch (error) {
      if (timedOut) throw new OpenRouterTimeoutError(timeoutMs, provider);
      throw error;
    } finally {
      clearTimeout(timeout);
      signal?.removeEventListener("abort", abortFromCaller);
    }

    if (!response.ok) {
      if (directGemini) {
        // Do not surface provider payloads that may echo credentials or prompts.
        // No automatic retry or OpenRouter fallback spends money on this path.
        throw new OpenRouterError(
          response.status === 429
            ? "Google Gemini's request limit has been reached. Please try again later."
            : `Google Gemini could not complete the request (HTTP ${response.status}).`,
          response.status,
        );
      }
      const errorBody = await response.text();
      throw new OpenRouterError(
        `OpenRouter ${response.status}: ${errorBody.slice(0, 500)}`,
        response.status,
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{
        finish_reason?: string | null;
        native_finish_reason?: string | null;
        message?: { content?: string };
      }>;
    };
    const choice = data.choices?.[0];
    const text = choice?.message?.content;
    const truncated = choice?.finish_reason === "length" || choice?.native_finish_reason === "length";
    if (truncated && !(allowTruncated && typeof text === "string" && text.length > 0)) {
      throw new OpenRouterTruncatedError(provider);
    }
    if (typeof text !== "string" || text.length === 0) {
      throw new OpenRouterError(`${provider} returned no content.`);
    }
    if (trace) {
      console.info("[ai-stage]", {
        ...trace,
        event: "model_response",
        provider,
        model,
        responseChars: text.length,
        finishReason: choice?.finish_reason ?? choice?.native_finish_reason ?? null,
        durationMs: Date.now() - requestStartedAt,
      });
    }
    return text;
  });
}

export function stripJsonFence(text: string): string {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    return trimmed.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  }
  return trimmed;
}

export function extractFirstJsonObject(text: string): string | null {
  let depth = 0;
  let start = -1;
  let inString = false;
  let escape = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (escape) {
      escape = false;
      continue;
    }
    if (ch === "\\") {
      escape = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === "{") {
      if (depth === 0) start = i;
      depth++;
    } else if (ch === "}") {
      depth--;
      if (depth === 0 && start >= 0) return text.slice(start, i + 1);
    }
  }
  return null;
}

/**
 * Recover text from a malformed, incomplete `\\u` escape without another AI
 * request. For example, `B\\u00furger` becomes `Burger`; valid four-digit
 * Unicode escapes are left untouched for JSON.parse to decode normally.
 */
export function repairInvalidUnicodeEscapes(text: string): string {
  return text.replace(/\\u[0-9a-fA-F]{0,3}(?=[^0-9a-fA-F]|$)/g, "");
}

export async function chatJson<T = unknown>(request: ChatRequest): Promise<T> {
  const text = await chatCompletion({ ...request, json: true });
  const parseStartedAt = Date.now();
  const stripped = stripJsonFence(text);
  try {
    const value = JSON.parse(stripped) as T;
    if (request.trace) {
      console.info("[ai-stage]", {
        ...request.trace,
        event: "response_parsed",
        durationMs: Date.now() - parseStartedAt,
      });
    }
    return value;
  } catch (parseError) {
    const repaired = repairInvalidUnicodeEscapes(stripped);
    if (repaired !== stripped) {
      try {
        return JSON.parse(repaired) as T;
      } catch {}
    }
    const candidate = extractFirstJsonObject(repaired);
    if (candidate) {
      try {
        return JSON.parse(candidate) as T;
      } catch {}
    }
    console.error("[chatJson] failed to parse JSON response", {
      error: parseError instanceof Error ? parseError.message : String(parseError),
      snippet: stripped.slice(0, 600),
    });
    throw new OpenRouterError("The AI returned a malformed response. Try again.");
  }
}
