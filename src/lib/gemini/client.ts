import "server-only";
import { CountedSemaphore, SemaphoreRejection } from "@/lib/security/semaphore";

// Default model. OpenRouter slug; override per-env with OPENROUTER_MODEL.
// (The `gemini/` namespace is historical — calls go to OpenRouter, not Gemini.)
export const MODEL_NAME = "anthropic/claude-haiku-4.5";

// Fast model for exercise GENERATION only (reading/UoE/writing items, listening
// transcripts, speaking seeds). Judges and graders — the answer-key check,
// verifyAlternativeAnswers, writing/speaking grading, explanations — stay on
// MODEL_NAME/OPENROUTER_MODEL. Measured on real prompts: haiku streams ~120
// tok/s (a cloze = ~8s); gemini-3.5-flash returns the same JSON in ~5s with
// answer keys the haiku examiner flags LESS often. Override per-env with
// OPENROUTER_GENERATION_MODEL (set it to "anthropic/claude-haiku-4.5" to
// restore the previous behavior).
export const GENERATION_MODEL =
  process.env.OPENROUTER_GENERATION_MODEL ?? "google/gemini-3.5-flash";

// Per-attempt generation model: the first attempt uses the fast model; any
// retry falls back to the default (strict) model, so an output that fails the
// Zod/shape/key validators self-heals on the model with the strongest prompt
// adherence instead of re-rolling the fast one.
export function generationModelFor(attempt: number): string | undefined {
  return attempt === 0 ? GENERATION_MODEL : undefined;
}

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

export interface ChatRequest {
  prompt: string;
  model?: string;
  json?: boolean;
  temperature?: number;
  topP?: number;
  maxTokens?: number;
  signal?: AbortSignal;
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
  maxWaitMs: parsePositiveInt(process.env.AI_QUEUE_WAIT_MS, 15000),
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
  signal,
}: ChatRequest): Promise<string> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new OpenRouterError("OPENROUTER_API_KEY is not configured.");
  }

  return withAiSlot(async () => {
    const body: Record<string, unknown> = {
      model,
      messages: [{ role: "user", content: prompt }],
      max_tokens: maxTokens ?? DEFAULT_MAX_TOKENS,
    };
    if (json) body.response_format = { type: "json_object" };
    if (temperature !== undefined) body.temperature = temperature;
    if (topP !== undefined) body.top_p = topP;

    const referer = process.env.OPENROUTER_REFERER ?? "http://localhost:3000";

    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": referer,
        "X-Title": "Nexas Work",
      },
      body: JSON.stringify(body),
      signal,
    });

    if (!response.ok) {
      const errorBody = await response.text();
      throw new OpenRouterError(
        `OpenRouter ${response.status}: ${errorBody.slice(0, 500)}`,
        response.status,
      );
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content;
    if (typeof text !== "string" || text.length === 0) {
      throw new OpenRouterError("OpenRouter returned no content.");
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

export async function chatJson<T = unknown>(request: ChatRequest): Promise<T> {
  const text = await chatCompletion({ ...request, json: true });
  const stripped = stripJsonFence(text);
  try {
    return JSON.parse(stripped) as T;
  } catch (parseError) {
    const candidate = extractFirstJsonObject(stripped);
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
