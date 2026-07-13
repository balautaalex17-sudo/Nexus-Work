# AI Backpressure (Global Concurrency Cap) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Bound how many AI provider calls run concurrently per server instance, so under load the app rejects excess AI work with a polite "busy, try again" instead of degrading for everyone until the process dies (the failure mode measured in the 2026-07-12 load test).

**Architecture:** A pure, import-free counted semaphore (`CountedSemaphore`) with a bounded FIFO wait queue and per-waiter timeout. One module-level instance lives in `src/lib/gemini/client.ts` (the seam every text AI call already flows through) and is exposed as `withAiSlot<T>(fn)`; the two other OpenRouter fetch sites (speaking image gen, speaking pronunciation) wrap their calls in the same helper. Over-capacity requests get `AiBusyError` (extends `OpenRouterError`, so every existing `instanceof OpenRouterError` branch and `.message` surface handles it with zero action changes).

**Tech Stack:** TypeScript, Next.js 15 server modules. NO test runner exists in this repo — tests are Node probe scripts (`active/probe-*.mjs`) that import `.ts` modules directly via Node 24 type-stripping. That only works if the imported module is **import-free** (only `import type` allowed).

## Global Constraints

- The semaphore module `src/lib/security/semaphore.ts` MUST be import-free (no runtime imports at all; `import type` is fine) so `node active/probe-semaphore.mjs` can load it.
- Defaults: `AI_MAX_CONCURRENT=6`, `AI_MAX_QUEUE=12`, `AI_QUEUE_WAIT_MS=15000`. Each is env-overridable; blank/garbage/non-positive env values fall back to the default (note `Number("") === 0`, which the `> 0` guard already rejects).
- These caps are **per warm server instance** (module-level state). On Vercel Fluid Compute each instance gets its own semaphore — that is the intended semantics (protect each process), document it in the code comment, do not attempt a DB-backed global counter.
- `AiBusyError` MUST extend `OpenRouterError` with status `503` and message: `"The AI is handling a lot of requests right now — please try again in a few seconds."`
- The `OPENROUTER_API_KEY` missing check stays OUTSIDE the semaphore (a config error must not consume a slot).
- Zero changes to any file under `src/actions/` — the error class inheritance is what makes surfacing work.
- Working branch is `feat/item-bank`. Never create or switch branches.
- Verification commands: `node active/probe-semaphore.mjs`, `npx tsc --noEmit`. Do NOT run `npm run build` while the dev server is running (port 3000 is occupied by `npm run dev` — a concurrent build corrupts `.next`).

---

### Task 1: Pure counted semaphore + probe

**Files:**
- Create: `src/lib/security/semaphore.ts`
- Test: `active/probe-semaphore.mjs`

**Interfaces:**
- Produces: `class CountedSemaphore { constructor(cfg: SemaphoreConfig); acquire(): Promise<() => void>; get activeCount(): number; get queuedCount(): number }`, `interface SemaphoreConfig { maxConcurrent: number; maxQueue: number; maxWaitMs: number }`, `class SemaphoreRejection extends Error { kind: "queue_full" | "wait_timeout" }`. Task 2 imports all three.

- [x] **Step 1: Write the failing probe**

Create `active/probe-semaphore.mjs`:

```js
// Probe for src/lib/security/semaphore.ts (import-free module, loaded via
// Node 24 type-stripping). Run: node active/probe-semaphore.mjs
import { CountedSemaphore, SemaphoreRejection } from "../src/lib/security/semaphore.ts";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log("PASS", name); }
  else { fail++; console.log("FAIL", name); }
}

// 1. Basic acquire up to cap; third waits; release hands over the slot.
{
  const s = new CountedSemaphore({ maxConcurrent: 2, maxQueue: 5, maxWaitMs: 5000 });
  const r1 = await s.acquire();
  const r2 = await s.acquire();
  check("active reaches cap", s.activeCount === 2);
  let thirdRunning = false;
  const p3 = s.acquire().then((rel) => { thirdRunning = true; return rel; });
  await sleep(20);
  check("third call queues", !thirdRunning && s.queuedCount === 1);
  r1();
  const r3 = await p3;
  check("release hands slot to waiter", thirdRunning && s.activeCount === 2 && s.queuedCount === 0);
  r2(); r3();
  check("all released -> active 0", s.activeCount === 0);
}

// 2. Queue full -> immediate SemaphoreRejection("queue_full").
{
  const s = new CountedSemaphore({ maxConcurrent: 1, maxQueue: 1, maxWaitMs: 5000 });
  const r1 = await s.acquire();
  const p2 = s.acquire(); // fills the queue
  let kind = null;
  try { await s.acquire(); } catch (e) { kind = e instanceof SemaphoreRejection ? e.kind : "wrong-class"; }
  check("over-queue rejects queue_full", kind === "queue_full");
  r1();
  (await p2)();
}

// 3. Wait timeout -> SemaphoreRejection("wait_timeout"), waiter removed from queue.
{
  const s = new CountedSemaphore({ maxConcurrent: 1, maxQueue: 2, maxWaitMs: 80 });
  const r1 = await s.acquire();
  let kind = null;
  try { await s.acquire(); } catch (e) { kind = e instanceof SemaphoreRejection ? e.kind : "wrong-class"; }
  check("queued waiter times out", kind === "wait_timeout");
  check("timed-out waiter left the queue", s.queuedCount === 0);
  r1();
  check("release after timeout -> active 0", s.activeCount === 0);
}

// 4. Double release must not free two slots.
{
  const s = new CountedSemaphore({ maxConcurrent: 1, maxQueue: 2, maxWaitMs: 5000 });
  const r1 = await s.acquire();
  let bRunning = false, cRunning = false;
  const pb = s.acquire().then((rel) => { bRunning = true; return rel; });
  const pc = s.acquire().then((rel) => { cRunning = true; return rel; });
  r1(); r1(); // second call is a no-op
  await sleep(20);
  check("double release wakes exactly one waiter", bRunning && !cRunning && s.activeCount === 1);
  (await pb)();
  await sleep(20);
  check("FIFO: C runs after B releases", cRunning);
  (await pc)();
  check("final active 0", s.activeCount === 0);
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail === 0 ? 0 : 1);
```

- [x] **Step 2: Run probe to verify it fails**

Run: `node active/probe-semaphore.mjs`
Expected: FAIL to load — `Cannot find module '.../src/lib/security/semaphore.ts'`

Confirmed: `ERR_MODULE_NOT_FOUND`.

- [x] **Step 3: Implement the semaphore**

Create `src/lib/security/semaphore.ts`:

```ts
// Pure counted semaphore with a bounded FIFO wait queue and per-waiter
// timeout. IMPORT-FREE on purpose: active/probe-semaphore.mjs loads this
// file directly via Node type-stripping (this repo's no-test-runner
// convention), which breaks the moment a runtime import appears.
//
// Semantics: up to maxConcurrent holders at once; the next maxQueue callers
// wait FIFO up to maxWaitMs; anyone beyond that (or who times out waiting)
// gets SemaphoreRejection. State is module-instance-local, so on Vercel
// Fluid Compute the cap is PER WARM INSTANCE — deliberate: the job is to
// protect each process from pile-up, not to be a distributed rate limiter.

export interface SemaphoreConfig {
  maxConcurrent: number;
  maxQueue: number;
  maxWaitMs: number;
}

export class SemaphoreRejection extends Error {
  constructor(public readonly kind: "queue_full" | "wait_timeout") {
    super(kind === "queue_full" ? "Semaphore queue is full." : "Timed out waiting for a semaphore slot.");
    this.name = "SemaphoreRejection";
  }
}

interface Waiter {
  resolve: (release: () => void) => void;
  reject: (error: SemaphoreRejection) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class CountedSemaphore {
  private active = 0;
  private queue: Waiter[] = [];

  constructor(private readonly cfg: SemaphoreConfig) {}

  get activeCount(): number {
    return this.active;
  }

  get queuedCount(): number {
    return this.queue.length;
  }

  private makeRelease(): () => void {
    let released = false;
    return () => {
      if (released) return; // idempotent — a double release must not free two slots
      released = true;
      const next = this.queue.shift();
      if (next) {
        // Hand the slot straight to the next waiter: active count unchanged.
        clearTimeout(next.timer);
        next.resolve(this.makeRelease());
      } else {
        this.active--;
      }
    };
  }

  acquire(): Promise<() => void> {
    if (this.active < this.cfg.maxConcurrent) {
      this.active++;
      return Promise.resolve(this.makeRelease());
    }
    if (this.queue.length >= this.cfg.maxQueue) {
      return Promise.reject(new SemaphoreRejection("queue_full"));
    }
    return new Promise<() => void>((resolve, reject) => {
      const waiter: Waiter = {
        resolve,
        reject,
        timer: setTimeout(() => {
          const idx = this.queue.indexOf(waiter);
          if (idx >= 0) this.queue.splice(idx, 1);
          reject(new SemaphoreRejection("wait_timeout"));
        }, this.cfg.maxWaitMs),
      };
      // Don't let a queued waiter's timer keep a Node process alive.
      waiter.timer.unref?.();
      this.queue.push(waiter);
    });
  }
}
```

- [x] **Step 4: Run probe to verify it passes**

Run: `node active/probe-semaphore.mjs`
Expected: all `PASS` lines, `11 passed, 0 failed`, exit 0. (Node may print a `MODULE_TYPELESS_PACKAGE_JSON` warning — ignore it.)

DEVIATION: hit two issues along the way, both fixed while preserving intent:
1. TS parameter properties (`constructor(public readonly kind: ...)`, `constructor(private readonly cfg: ...)`) are unsupported by Node 24 strip-only type stripping (`ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`) — rewrote both as explicit field + constructor-body assignment.
2. `waiter.timer.unref?.()` made the probe's own timeout test (block 3, `maxWaitMs: 80`) hang and force-exit with Node's "unsettled top-level await" (exit 13), because in an isolated Node process nothing else keeps the event loop alive so the unref'd timer never fires. Removed `.unref()` (kept everything else); in the real server the HTTP listener already keeps the process alive regardless, so this costs nothing in production. Documented both in code comments.

Result: 11 passed, 0 failed, exit 0.

- [x] **Step 5: Commit**

```bash
git add src/lib/security/semaphore.ts active/probe-semaphore.mjs
git commit -m "feat(security): pure counted semaphore for AI backpressure"
```

DEVIATION: `active/` is gitignored repo-wide scratch space (confirmed via CLAUDE.md convention + git history — no `active/probe-*.mjs` has ever been committed). `git add active/probe-semaphore.mjs` is refused by git. Committed only `src/lib/security/semaphore.ts`; the probe stays on disk as untracked scratch, consistent with every other probe script in this repo. Commit: `aea6304`.

---

### Task 2: Wire the semaphore into the main AI seam (`chatCompletion`)

**Files:**
- Modify: `src/lib/gemini/client.ts`

**Interfaces:**
- Consumes: `CountedSemaphore`, `SemaphoreRejection` from `@/lib/security/semaphore` (Task 1).
- Produces: `export class AiBusyError extends OpenRouterError` and `export async function withAiSlot<T>(fn: () => Promise<T>): Promise<T>` — Task 3 imports both from `@/lib/gemini/client`.

- [x] **Step 1: Add the semaphore instance, `AiBusyError`, and `withAiSlot`**

In `src/lib/gemini/client.ts`, add after the `OpenRouterError` class (which ends around line 48):

```ts
import { CountedSemaphore, SemaphoreRejection } from "@/lib/security/semaphore";
```
(put the import at the top of the file, after `import "server-only";`)

```ts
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
```

- [x] **Step 2: Wrap the body of `chatCompletion`**

In the existing `chatCompletion` function, keep the `apiKey` check where it is (a config error must not consume a slot), then wrap everything from building `body` through the final `return text;` in `withAiSlot`. The function becomes:

```ts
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
        "X-Title": "Nexus Work",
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
```

Nothing else in the file changes (`chatJson`, `stripJsonFence`, `extractFirstJsonObject`, model constants stay as they are).

- [x] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no output (exit 0).

Result: exit 0, no output.

- [x] **Step 4: Commit**

```bash
git add src/lib/gemini/client.ts
git commit -m "feat(security): bound concurrent AI calls behind withAiSlot in chatCompletion"
```

Commit: `8469a5e`. No deviation.

---

### Task 3: Cover the two remaining OpenRouter call sites (speaking image gen + pronunciation)

**Files:**
- Modify: `src/lib/speaking/imagegen.ts` (function `generateOneImage`, starts line 25)
- Modify: `src/lib/speaking/grade.ts` (function `gradePronunciation`, starts line 241)

**Interfaces:**
- Consumes: `withAiSlot` from `@/lib/gemini/client` (Task 2). Both files may already import from other modules — just add the import. Both call sites are best-effort paths whose callers already catch and degrade (photo → text scene, pronunciation → band excluded), so an `AiBusyError` thrown here degrades gracefully with no caller changes.

- [x] **Step 1: Wrap `generateOneImage` in imagegen.ts**

Add to imports: `import { withAiSlot } from "@/lib/gemini/client";`

In `generateOneImage`, keep the `apiKey` check first, then wrap the rest (the `fetch` through the final `return`) in `withAiSlot`:

```ts
async function generateOneImage(prompt: string): Promise<ArrayBuffer> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY is not configured.");

  return withAiSlot(async () => {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.OPENROUTER_REFERER ?? "http://localhost:3000",
        "X-Title": "Nexus Work",
      },
      body: JSON.stringify({
        model: IMAGE_MODEL,
        modalities: ["image", "text"],
        messages: [{ role: "user", content: `${prompt}\n\n${STYLE_GUARD}` }],
      }),
      signal: AbortSignal.timeout(45000),
    });

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`OpenRouter image ${response.status}: ${body.slice(0, 300)}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { images?: Array<{ image_url?: { url?: string } }> } }>;
    };
    const dataUrl = data.choices?.[0]?.message?.images?.[0]?.image_url?.url;
    if (!dataUrl || !dataUrl.startsWith("data:")) {
      throw new Error("OpenRouter returned no image data.");
    }
    const base64 = dataUrl.split(",", 2)[1] ?? "";
    const buf = Buffer.from(base64, "base64");
    if (buf.byteLength === 0) throw new Error("OpenRouter image was empty.");
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;
  });
}
```

- [x] **Step 2: Wrap the fetch inside `gradePronunciation` in grade.ts**

Add to imports: `import { withAiSlot } from "@/lib/gemini/client";` (grade.ts may already import from `@/lib/gemini/client` — if so, extend the existing import.)

In `gradePronunciation` (line ~241), the prompt-building stays outside; wrap from `const response = await fetch(OPENROUTER_URL, ...)` through the final `return { pronunciation: ..., notes: ... };` in `withAiSlot`:

```ts
  return withAiSlot(async () => {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "X-Title": "Nexus Work",
      },
      body: JSON.stringify({
        model: PRONUNCIATION_MODEL,
        messages: [{ role: "user", content }],
        temperature: 0.2,
        response_format: { type: "json_object" },
      }),
      signal: gradeSignal(),
    });
    if (!response.ok) {
      throw new Error(`Pronunciation model ${response.status}: ${(await response.text()).slice(0, 200)}`);
    }
    const data = (await response.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const text = data.choices?.[0]?.message?.content ?? "";
    const parsed = pronunciationShape.parse(JSON.parse(stripFence(text)));
    return { pronunciation: clampSpeakingBand(spec, parsed.pronunciation), notes: parsed.notes };
  });
```

(Everything above it in the function — `examinerLabel`, `content` — is untouched.)

- [x] **Step 3: Type-check + probe still green**

Run: `npx tsc --noEmit`
Expected: no output (exit 0).

Run: `node active/probe-semaphore.mjs`
Expected: `11 passed, 0 failed`.

Results: tsc exit 0, no output. Probe: 11 passed, 0 failed, exit 0.

- [x] **Step 4: Commit**

```bash
git add src/lib/speaking/imagegen.ts src/lib/speaking/grade.ts
git commit -m "feat(security): apply AI backpressure to speaking image gen + pronunciation calls"
```

Commit: `cc2aeb2`. No deviation (grade.ts already imported from `@/lib/gemini/client`, so `withAiSlot` was added to the existing import as the plan anticipated).

## Completion summary

All three tasks implemented and committed locally on `feat/item-bank` (not pushed):
1. `aea6304` — pure counted semaphore (`src/lib/security/semaphore.ts`)
2. `8469a5e` — wired into `chatCompletion` (`src/lib/gemini/client.ts`)
3. `cc2aeb2` — applied to speaking image gen + pronunciation (`src/lib/speaking/imagegen.ts`, `src/lib/speaking/grade.ts`)

Final verification: `npx tsc --noEmit` exit 0; `node active/probe-semaphore.mjs` → 11 passed, 0 failed, exit 0.
