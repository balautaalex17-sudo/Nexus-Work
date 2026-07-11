# Instant Learn (pre-warming + article bank) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Learn feel instant — feeds serve from the shared `leveled_articles` bank immediately (stale-while-revalidate), and article bodies + glosses are pre-generated in the background for the items each user is most likely to open.

**Architecture:** No new content store — `leveled_articles` is the bank. Three seams change: (1) `getFeed` serves any viable banked rows (3-day window) instantly and schedules its own `after()` background top-up when past the 1h freshness mark; (2) a new `warm.ts` job levels bodies + pre-glosses the user's L1 for predicted-open articles, triggered from `after()` at feed serve and article open; (3) a daily cron warms active users' anchor topics. Locks + a daily budget + a kill switch bound all background spend. Every warm path is best-effort; the on-demand paths remain the unchanged fallback.

**Tech Stack:** Next.js 15 server actions + `after()` from `next/server`, Supabase (admin client + one migration), existing OpenRouter pipelines (`levelArticleBody`, `translateWords`). No new dependencies.

**Spec:** `docs/superpowers/specs/2026-07-09-instant-learn-design.md`

## Global Constraints

- Branch: `feat/item-bank` — never create or switch branches.
- Subagents run on Sonnet; orchestrator (Fable) wires cross-file seams and applies migrations via Supabase MCP (project `sixsfvbsfkokukszmoyt`).
- No test runner exists: the test cycle is node probes (`.mjs` via Node 24 type-stripping) + `npx tsc --noEmit`. Never run `npm run build` while a dev server is running.
- Kill switch env: `DISABLE_LEARN_WARM=1` gates every background warm. Budget env: `LEARN_WARM_DAILY_LIMIT` (default 300). Numeric envs use the trim+range guard pattern, never bare `Number()` (blank string trap).
- Constants: viability window = 3 days (`RECENT_WINDOW_MS` value), freshness mark = 1h (`FEED_TTL_MS`), K = 6 warmed per feed serve, article-open warm = prev + next + 2 related, cron cohort = active within 7 days, cron user cap = 20/run.
- Pure prediction module must be import-free (node-probe recipe: type-only imports allowed, nothing else).
- `"use server"` files may only EXPORT async actions; shared helpers live in lib modules.
- Commit after each task with the `Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>` trailer, staging only that task's files (`git add <paths>`, never `-A`; commit via `git commit -F <file>` when the message has special chars). PowerShell: run `git add` as its own command.
- Warm failures are swallowed + `console.error("[warm] ...")`-logged. Warming must never change what a response returns.

---

### Task 1: Migration 0046 — `warm_locks` + `warm_budget`

**Files:**
- Create: `supabase/migrations/0046_learn_warm.sql`

**Interfaces:**
- Produces: RPC `acquire_warm_lock(p_key text, p_ttl_seconds integer) returns boolean` and RPC `consume_warm_budget(p_limit integer, p_cost integer) returns boolean` — both service-role only, called by Task 3's wrappers via the admin client.

- [ ] **Step 1: Write the migration**

```sql
-- Instant Learn (spec 2026-07-09): background-warm coordination.
-- warm_locks: at most ONE background job per key (feed refresh / article warm)
-- at a time; concurrent after() warms for a hot key would double-spend AI calls.
-- warm_budget: a GLOBAL daily cap on background warm AI spend (not per-user --
-- warming is shared-bank work). Service-role only, like pool_refill_locks.

create table if not exists public.warm_locks (
  lock_key text primary key,
  locked_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.warm_locks enable row level security;

-- Atomic acquire: insert the lock, or take over an EXPIRED one. Exactly one
-- caller wins; `found` is false when a live lock is held by someone else.
-- (Copies the proven acquire_pool_refill_lock pattern from 0042.)
create or replace function public.acquire_warm_lock(
  p_key text,
  p_ttl_seconds integer default 180
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  insert into public.warm_locks (lock_key, locked_at, expires_at)
    values (p_key, v_now, v_now + make_interval(secs => p_ttl_seconds))
  on conflict (lock_key) do update
    set locked_at = excluded.locked_at, expires_at = excluded.expires_at
    where warm_locks.expires_at < excluded.locked_at;
  return found;
end;
$$;

revoke all on function public.acquire_warm_lock(text, integer) from public, anon, authenticated;
grant execute on function public.acquire_warm_lock(text, integer) to service_role;

-- Daily global budget: one row per UTC day, atomic upsert-increment. Returns
-- true while the incremented count is still <= the limit. p_cost lets one
-- warmed article (level + gloss = 2 AI calls) consume 2 units in one round trip.
create table if not exists public.warm_budget (
  day text primary key,
  count integer not null default 0
);

alter table public.warm_budget enable row level security;

create or replace function public.consume_warm_budget(
  p_limit integer,
  p_cost integer default 1
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day text := to_char(now() at time zone 'utc', 'YYYY-MM-DD');
  v_count integer;
begin
  insert into public.warm_budget (day, count)
    values (v_day, p_cost)
  on conflict (day) do update
    set count = public.warm_budget.count + p_cost
  returning count into v_count;
  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_warm_budget(integer, integer) from public, anon, authenticated;
grant execute on function public.consume_warm_budget(integer, integer) to service_role;

notify pgrst, 'reload schema';
```

- [ ] **Step 2: Orchestrator applies it live** (Supabase MCP `apply_migration`, project `sixsfvbsfkokukszmoyt`) and probes via `execute_sql`:

```sql
-- P1 first acquire wins; P2 held lock refuses; P3 expired lock is taken over
select public.acquire_warm_lock('t:probe', 60);            -- expect true
select public.acquire_warm_lock('t:probe', 60);            -- expect false
update public.warm_locks set expires_at = now() - interval '1 minute' where lock_key = 't:probe';
select public.acquire_warm_lock('t:probe', 60);            -- expect true
delete from public.warm_locks where lock_key = 't:probe';
-- P4 budget counts and caps
select public.consume_warm_budget(3, 2);                   -- expect true (2)
select public.consume_warm_budget(3, 2);                   -- expect false (4)
delete from public.warm_budget where day = to_char(now() at time zone 'utc', 'YYYY-MM-DD');
```

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/0046_learn_warm.sql
git commit -m "feat(learn): warm_locks + warm_budget migration for background pre-warming"
```

---

### Task 2: `predictOpens.ts` (pure) + node probe

**Files:**
- Create: `src/lib/teaching/news/predictOpens.ts`
- Create: `active/probe-predict.mjs` (probe; `active/` is gitignored — do not commit)

**Interfaces:**
- Produces: `predictOpens(items: PredictItem[], signals: PredictSignals, k?: number): string[]` (returns article ids, best first). Consumed by Task 6 (action triggers) and Task 7 (cron).

- [ ] **Step 1: Write the probe first (the failing test)**

```js
// active/probe-predict.mjs — run: node active/probe-predict.mjs
import { predictOpens } from "../src/lib/teaching/news/predictOpens.ts";

let fail = 0;
const ok = (cond, name) => { if (!cond) { fail++; console.error("FAIL", name); } else console.log("ok  ", name); };

const item = (id, index, topic, hasPhoto = true) => ({ id, index, topic, hasPhoto });
const none = { anchorTopic: null, affinityTopics: [] };

// 1. Hero always first when signals are flat.
ok(predictOpens([item("a", 0, "space"), item("b", 1, "space"), item("c", 2, "space")], none, 2)[0] === "a", "hero first");
// 2. k caps the result.
ok(predictOpens([item("a", 0, "x"), item("b", 1, "x"), item("c", 2, "x")], none, 2).length === 2, "k cap");
// 3. Photo breaks a positional tie upward: photoless item at index 1 loses to photo item at index 2? No —
//    position dominates adjacent ranks; photo only nudges. Verify photo bonus < one position step:
const r3 = predictOpens([item("a", 1, "x", false), item("b", 2, "x", true)], none, 2);
ok(r3[0] === "a", "position outweighs photo");
// 4. Affinity outranks mid-list position: a saved-topic item at index 5 beats a neutral item at index 2.
const sig = { anchorTopic: "space", affinityTopics: ["cars"] };
const r4 = predictOpens([item("n", 2, "food"), item("f", 5, "cars")], sig, 2);
ok(r4[0] === "f", "affinity outranks mid position");
// 5. Anchor topic gets a boost too.
const r5 = predictOpens([item("n", 2, "food"), item("s", 4, "space")], sig, 2);
ok(r5[0] === "s", "anchor boost");
// 6. Hero beats affinity (position 0 is the strongest single signal).
const r6 = predictOpens([item("h", 0, "food"), item("f", 3, "cars")], sig, 2);
ok(r6[0] === "h", "hero beats affinity");
// 7. Empty input → empty output; k > items is safe.
ok(predictOpens([], sig, 6).length === 0, "empty safe");
// 8. Deterministic: same input, same output.
ok(JSON.stringify(predictOpens([item("a",0,"x"),item("b",1,"x")], none, 6)) === JSON.stringify(predictOpens([item("a",0,"x"),item("b",1,"x")], none, 6)), "deterministic");

process.exit(fail ? 1 : 0);
```

- [ ] **Step 2: Run it to verify it fails**

Run: `node active/probe-predict.mjs`
Expected: FAIL — `ERR_MODULE_NOT_FOUND` (module doesn't exist yet).

- [ ] **Step 3: Implement the module**

```ts
// src/lib/teaching/news/predictOpens.ts
// Pure, import-free open-likelihood ranking (the poolFit/forYouTopics recipe --
// no imports / no "server-only" so active/probe-predict.mjs can import and
// verify this exact shipping logic). Deterministic, no AI call: scores each
// feed item by position (hero dominates), topic affinity from the learner's
// existing For-You signals, and a small photo nudge. Used to pick which
// articles get their bodies + glosses pre-warmed in the background.

export interface PredictItem {
  id: string;
  /** Zero-based feed position (0 = hero). */
  index: number;
  /** The item's topic (For You items carry sourceTopic; topic feeds all share one). */
  topic: string;
  hasPhoto: boolean;
}

export interface PredictSignals {
  /** The learner's interest anchor (preferences.learn.topic), lowercased ok. */
  anchorTopic: string | null;
  /** Topics of articles the learner read/saved words from (lowercased ok). */
  affinityTopics: string[];
}

/** Default number of articles warmed per feed serve (spec K). */
export const PREDICT_K = 6;

// Weights: position decays 1/(1+index) with a hero bonus so index 0 is the
// single strongest signal; affinity (saved/read topic) outranks a mid-list
// position but never the hero; photo is a tie-nudge smaller than one position
// step between adjacent top ranks.
const HERO_BONUS = 1.5;
const ANCHOR_BONUS = 0.8;
const AFFINITY_BONUS = 1.0;
const PHOTO_BONUS = 0.15;

function norm(t: string | null | undefined): string {
  return (t ?? "").toLowerCase().trim();
}

/** Rank items by predicted open likelihood; returns the top-k ids, best first. */
export function predictOpens(
  items: PredictItem[],
  signals: PredictSignals,
  k: number = PREDICT_K,
): string[] {
  const anchor = norm(signals.anchorTopic);
  const affinity = new Set(signals.affinityTopics.map(norm).filter(Boolean));

  const scored = items.map((it) => {
    let score = 1 / (1 + it.index);
    if (it.index === 0) score += HERO_BONUS;
    const topic = norm(it.topic);
    if (topic && affinity.has(topic)) score += AFFINITY_BONUS;
    if (topic && anchor && topic === anchor) score += ANCHOR_BONUS;
    if (it.hasPhoto) score += PHOTO_BONUS;
    return { id: it.id, index: it.index, score };
  });

  // Stable: score desc, then original position asc (deterministic ties).
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, Math.max(0, k)).map((s) => s.id);
}
```

- [ ] **Step 4: Run the probe to verify it passes**

Run: `node active/probe-predict.mjs`
Expected: 8 × `ok`, exit 0. If assertion 3 or 4 fails, tune only the constants (photo must stay below the position step between index 1→2 ≈ 0.166; affinity 1.0 must exceed the gap between index 2 and index 5 positions ≈ 0.167 — it does by construction).

- [ ] **Step 5: Type-check and commit**

Run: `npx tsc --noEmit` — expect no errors in `predictOpens.ts` (ignore unrelated files).

```bash
git add src/lib/teaching/news/predictOpens.ts
git commit -m "feat(learn): pure predictOpens ranking for warm-target selection"
```

---

### Task 3: `warmGuards.ts` — kill switch, lock, budget wrappers

**Files:**
- Create: `src/lib/teaching/news/warmGuards.ts`

**Interfaces:**
- Consumes: Task 1's RPCs via `createAdminClient()` from `@/lib/supabase/admin`.
- Produces: `warmDisabled(): boolean`, `acquireWarmLock(key: string, ttlSeconds?: number): Promise<boolean>`, `consumeWarmBudget(cost: number): Promise<boolean>`. Consumed by Tasks 4, 5, 7. Kept separate from `warm.ts` so `feed.ts` (Task 5) can import guards without importing `warm.ts` (which imports `feed.ts` — avoids the cycle).

- [ ] **Step 1: Implement**

```ts
// src/lib/teaching/news/warmGuards.ts
import "server-only";

import { createAdminClient } from "@/lib/supabase/admin";

// Shared guards for every background warm path (feed refresh, article warm,
// cron). Lives apart from warm.ts so feed.ts can import guards without a
// feed.ts <-> warm.ts import cycle. All three are fail-CLOSED for spend:
// an RPC error means "don't warm" (the lazy on-demand path still works).

/** Kill switch: DISABLE_LEARN_WARM=1 stops all background warming. */
export function warmDisabled(): boolean {
  return process.env.DISABLE_LEARN_WARM === "1";
}

/** Daily global AI-call budget for background warming (trim+range guard —
 *  a blank env must not become 0 and silently disable warming). */
export function warmDailyLimit(): number {
  const raw = process.env.LEARN_WARM_DAILY_LIMIT?.trim();
  if (!raw) return 300;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n <= 100000 ? Math.floor(n) : 300;
}

/** Atomic acquire-or-takeover-expired; false = someone else holds it live. */
export async function acquireWarmLock(key: string, ttlSeconds = 180): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("acquire_warm_lock", {
      p_key: key,
      p_ttl_seconds: ttlSeconds,
    });
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}

/** Spend `cost` units of today's global warm budget; false = over budget. */
export async function consumeWarmBudget(cost: number): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("consume_warm_budget", {
      p_limit: warmDailyLimit(),
      p_cost: cost,
    });
    if (error) return false;
    return data === true;
  } catch {
    return false;
  }
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit` — no new errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/teaching/news/warmGuards.ts
git commit -m "feat(learn): warm guards (kill switch, lock, daily budget)"
```

---

### Task 4: `warm.ts` + `nativeLang.ts` — the warm job and the L1 resolver move

**Files:**
- Create: `src/lib/teaching/news/warm.ts`
- Create: `src/lib/teaching/nativeLang.ts`

**Interfaces:**
- Consumes: `getOrLevelArticle`, `getArticleGlossSource`, `saveArticleGlosses` from `@/lib/teaching/news/feed`; `translateWords`, `languageName` from `@/lib/teaching/translate`; `extractAllWords` from `@/lib/teaching/words`; Task 3's guards.
- Produces:
  - `warmArticles(articleIds: string[], l1LangCode: string | null): Promise<void>` — levels missing bodies + pre-glosses for that L1; never throws. Consumed by Tasks 6 and 7.
  - `ensureArticleGlosses(articleId: string, langKey: string, toLangName: string): Promise<Record<string, string>>` — the gloss core used by `warmArticles`. It intentionally mirrors `glossArticleAction`'s inline pipeline (both converge on the same `body.glosses[langKey]` cache); Task 6 does NOT reroute the action through it. `MAX_PREGLOSS_WORDS = 240` moves here (exported; Task 6 imports it).
  - `resolveNativeLang(supabase: SupabaseClient, userId: string): Promise<string | null>` in `nativeLang.ts` — verbatim move of the private helper currently at `src/actions/teaching.ts:596-615` (do NOT edit teaching.ts in this task; Task 6 swaps it to the import).

- [ ] **Step 1: Create `nativeLang.ts` (verbatim move)**

```ts
// src/lib/teaching/nativeLang.ts
import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveLocale } from "@/i18n/locale";

/**
 * The language to gloss/translate words INTO. Most learners never separately
 * visit Settings to pick a distinct "native language" — they only set the
 * interface language, and expect tap-to-translate to land there. So: an
 * explicit native_language wins if set, otherwise fall back to ui_language
 * (when it's not the English default), otherwise the rendered locale, else null.
 * (Moved verbatim from actions/teaching.ts so background warm jobs can share it.)
 */
export async function resolveNativeLang(
  supabase: SupabaseClient,
  userId: string,
): Promise<string | null> {
  const { data } = await supabase
    .from("profiles")
    .select("native_language, ui_language")
    .eq("id", userId)
    .maybeSingle<{ native_language: string | null; ui_language: string | null }>();
  const native = data?.native_language;
  if (typeof native === "string" && native.trim()) return native.trim();
  const ui = data?.ui_language;
  if (typeof ui === "string" && ui.trim() && ui.trim() !== "en") return ui.trim();

  const resolved = await resolveLocale();
  if (resolved && resolved !== "en") return resolved;
  return null;
}
```

Check the exact import path for `resolveLocale` first: `grep -n "resolveLocale" src/actions/teaching.ts` and copy that file's import. Copy the original comment style from teaching.ts if it differs from the above.

- [ ] **Step 2: Create `warm.ts`**

```ts
// src/lib/teaching/news/warm.ts
import "server-only";

import { getOrLevelArticle, getArticleGlossSource, saveArticleGlosses } from "@/lib/teaching/news/feed";
import { translateWords, languageName } from "@/lib/teaching/translate";
import { extractAllWords } from "@/lib/teaching/words";
import { warmDisabled, acquireWarmLock, consumeWarmBudget } from "@/lib/teaching/news/warmGuards";

// Background pre-warm job (Instant Learn spec §3-4). Runs inside next/server
// after() — post-response — so it must NEVER throw and never affects what the
// learner sees. Warming an article = level its body if missing (shared row,
// benefits every user) + pre-gloss for the triggering user's L1 (shared with
// every same-L1 learner). The on-open lazy paths remain the unchanged fallback.

/** Pre-gloss cap — includes function words (extractAllWords); sized above the
 *  content-word harvest cap (see actions/teaching.ts rationale). */
export const MAX_PREGLOSS_WORDS = 240;

const WARM_ARTICLE_LOCK_TTL = 120; // seconds; a level+gloss round is ~5-15s
const WARM_COST_PER_ARTICLE = 2; // level + gloss = up to 2 AI calls

/**
 * Shared gloss core: translate the article's not-yet-cached words into one L1
 * and persist the merged map on the shared row. Returns the full gloss map.
 * Extracted from glossArticleAction so background warming and the on-open
 * action run the identical pipeline (Task 6 refactors the action onto this).
 */
export async function ensureArticleGlosses(
  articleId: string,
  langKey: string,
  toLangName: string,
): Promise<Record<string, string>> {
  const src = await getArticleGlossSource(articleId, langKey);
  if (!src) return {};
  const words = extractAllWords(src.paragraphs.join("\n")).slice(0, MAX_PREGLOSS_WORDS);
  const missing = words.filter((w) => !(w in src.cached));
  if (missing.length === 0) return src.cached;
  const fresh = await translateWords(missing, src.sourceLangName, toLangName);
  if (Object.keys(fresh).length === 0) return src.cached;
  const merged = { ...src.cached, ...fresh };
  await saveArticleGlosses(articleId, langKey, merged);
  return merged;
}

/**
 * Warm a batch of articles for one learner's L1: body first (getOrLevelArticle
 * levels + caches if missing), then glosses. Sequential — after() has time and
 * sequential keeps provider pressure low. Per-article lock so concurrent users
 * triggering the same article don't double-spend. Best-effort throughout.
 */
export async function warmArticles(
  articleIds: string[],
  l1LangCode: string | null,
): Promise<void> {
  if (warmDisabled() || articleIds.length === 0) return;
  const langKey = l1LangCode ?? "en";
  const toLang = languageName(l1LangCode);

  for (const id of articleIds) {
    try {
      const locked = await acquireWarmLock(`article:${id}:${langKey}`, WARM_ARTICLE_LOCK_TTL);
      if (!locked) continue;
      if (!(await consumeWarmBudget(WARM_COST_PER_ARTICLE))) return; // budget spent for today

      // Level the body if missing (no-op read when already leveled).
      await getOrLevelArticle(id);
      // Pre-gloss for this L1 (no-op when the cache already covers the words).
      await ensureArticleGlosses(id, langKey, toLang);
    } catch (error) {
      console.error("[warm] warmArticles failed for", id, error);
    }
  }
}
```

Note: `getOrLevelArticle` throws `LEVEL_FAILED` on a transient AI failure — the per-article try/catch above absorbs it (that article stays lazy; the loop continues).

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit` — no new errors. (`translateWords(words, fromLangName, toLangName)` — verify the exact parameter order against `src/lib/teaching/translate.ts:107` before finishing; the gloss action at `src/actions/teaching.ts:657` calls `translateWords(missing, src.sourceLangName, toLang)` — match it.)

- [ ] **Step 4: Commit**

```bash
git add src/lib/teaching/news/warm.ts src/lib/teaching/nativeLang.ts
git commit -m "feat(learn): warmArticles job + shared gloss core + nativeLang resolver module"
```

---

### Task 5: `feed.ts` — bank-first serving + stale-while-revalidate

**Files:**
- Modify: `src/lib/teaching/news/feed.ts` (the `getFeed` function, `src/lib/teaching/news/feed.ts:71-192`, plus the constants block at the top)

**Interfaces:**
- Consumes: `warmDisabled`, `acquireWarmLock`, `consumeWarmBudget` from Task 3; `after` from `next/server`.
- Produces: `getFeed` keeps its exact signature and return type (`Promise<FeedArticle[]>`) — all existing callers (`getForYouFeed`, `actions/teaching.ts`) inherit the new behavior with zero changes. New exported constant `FEED_VIABLE_MS`.

- [ ] **Step 1: Add constants + import**

At the top of `feed.ts`, next to `FEED_TTL_MS`:

```ts
import { after } from "next/server";
import { warmDisabled, acquireWarmLock, consumeWarmBudget } from "@/lib/teaching/news/warmGuards";
```

```ts
const FEED_TTL_MS = 60 * 60 * 1000; // freshness mark: past this, serve + background top-up (no longer a serve gate)
/** Article-bank viability: banked rows are feed-servable this long (spec §1).
 *  Matches RECENT_WINDOW_MS so feeds and rails agree on what "current" means. */
export const FEED_VIABLE_MS = 3 * 24 * 60 * 60 * 1000;
const FEED_REFRESH_LOCK_TTL = 180; // seconds; one background top-up per topic cell
const FEED_REFRESH_COST = 3; // expandQueries + levelHeadlines ≈ 2-3 AI calls
```

- [ ] **Step 2: Restructure `getFeed` into cached-serve + extracted cold path**

Split the current function body: everything from `const pool = await fetchCandidates(...)` (line ~110) to the final `return rows.map(...)` becomes a new private `fetchAndStoreFeed` with the same local logic, so both the blocking cold path and the background refresh share one implementation:

```ts
export async function getFeed(
  topic: string,
  level: string,
  language: string,
  opts?: FeedOpts,
): Promise<FeedArticle[]> {
  const admin = createAdminClient();
  const topicNorm = topic.toLowerCase().trim();
  const since = new Date(Date.now() - FEED_VIABLE_MS).toISOString();
  const exclude = new Set(opts?.excludeIds ?? []);

  // Bank-first (spec §1-2): serve any VIABLE banked rows immediately — the 3-day
  // window, not the old 1h TTL. The 1h mark now only decides whether a silent
  // background top-up runs. A forced refresh (user's refresh button) still
  // skips the cache and blocks, preserving its "visibly new stories" contract.
  if (!opts?.force) {
    const { data: cached } = await admin
      .from("leveled_articles")
      .select("id, title, source_name, image_url, source_url, level, created_at, published_at:body->>published_at")
      .eq("topic", topicNorm)
      .eq("level", level)
      .eq("body->>language", language)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(FEED_LIMIT);

    if (cached && cached.length >= FEED_MIN_CACHED) {
      const newest = Date.parse(cached[0].created_at);
      if (Number.isFinite(newest) && Date.now() - newest > FEED_TTL_MS) {
        scheduleFeedRefresh(topic, level, language);
      }
      return cached.map((r, i) =>
        toFeedArticle(r.id, r.title, r.source_name, r.image_url, r.source_url, level, i, r.published_at),
      );
    }
  }

  return fetchAndStoreFeed(topic, level, language, exclude);
}

/** Background top-up: re-run the cold pipeline post-response. Lock + budget +
 *  kill-switch guarded; best-effort (a failure just leaves the stale-but-viable
 *  feed serving until the next trigger). */
function scheduleFeedRefresh(topic: string, level: string, language: string): void {
  if (warmDisabled()) return;
  after(async () => {
    try {
      const key = `feed:${topic.toLowerCase().trim()}:${level}:${language}`;
      if (!(await acquireWarmLock(key, FEED_REFRESH_LOCK_TTL))) return;
      if (!(await consumeWarmBudget(FEED_REFRESH_COST))) return;
      await fetchAndStoreFeed(topic, level, language, new Set());
    } catch (error) {
      console.error("[warm] feed refresh failed", topic, error);
    }
  });
}

async function fetchAndStoreFeed(
  topic: string,
  level: string,
  language: string,
  exclude: Set<string>,
): Promise<FeedArticle[]> {
  const admin = createAdminClient();
  const topicNorm = topic.toLowerCase().trim();
  const langName = learnLangName(language);
  // ... the EXISTING cold-path body from the current getFeed, verbatim:
  // fetchCandidates → levelHeadlines + enrich (Promise.all) → merge → exclude
  // filter → rankAndSelect → cacheNewsImage → staggered created_at rows →
  // upsert → return rows.map(toFeedArticle). Do not change its logic.
  ...
}
```

Implementation notes for the agent:
- The cold-path body moves verbatim — the only edits are that `admin`, `topicNorm`, `langName`, `exclude` now come from `fetchAndStoreFeed`'s own scope.
- The cached SELECT adds `created_at` to the column list (needed for the staleness check) — keep the `published_at:body->>published_at` alias.
- `after()` inside a lib function is fine on Next 15.5 (it runs in server-action/RSC request scope; the item bank's `fillCell` precedent). `scheduleFeedRefresh` must be called only from within `getFeed` (request scope).
- Do NOT touch `getForYouFeed`, rails, gloss functions, or `getOrLevelArticle`.

- [ ] **Step 3: Type-check + build sanity**

Run: `npx tsc --noEmit` — no new errors.
Run: `npm run build` (dev server stopped) — green.

- [ ] **Step 4: Manual verify against the live DB (orchestrator or agent with dev server)**

Start `npm run dev` (log to `./active/dev-server.log`), log in as `test@nexuswork.app` / `NexusDemo2026!`, open `/learn`, search a topic that was fetched earlier today (e.g. the anchor topic): the feed must render instantly (no skeleton-then-wait on a warm topic). Then check `active/dev-server.log` for `[warm] feed refresh failed` absence and Supabase for new `warm_locks` rows (`select * from warm_locks where lock_key like 'feed:%'`).

- [ ] **Step 5: Commit**

```bash
git add src/lib/teaching/news/feed.ts
git commit -m "feat(learn): bank-first feed serving + stale-while-revalidate background top-up"
```

---

### Task 6: Action-layer warm triggers + gloss action refactor

**Files:**
- Modify: `src/actions/teaching.ts` (only these spots: the imports block; `getFeedAction` ~line 289; `getForYouFeedAction` ~317; `getFeedBundleAction` ~412; `getForYouBundleAction` ~450; `getArticleAction` ~569; `glossArticleAction` ~635; delete the private `resolveNativeLang` ~596-615 and the `MAX_PREGLOSS_WORDS` const ~627)

**Interfaces:**
- Consumes: `warmArticles`, `ensureArticleGlosses`, `MAX_PREGLOSS_WORDS` from `@/lib/teaching/news/warm`; `resolveNativeLang` from `@/lib/teaching/nativeLang`; `predictOpens` from `@/lib/teaching/news/predictOpens`; `getRelatedArticles`, `getArticleNeighbors` from `@/lib/teaching/news/feed`; `after` from `next/server`; `warmDisabled` from `@/lib/teaching/news/warmGuards`.
- Produces: no signature changes to any exported action — warming is invisible to callers.

- [ ] **Step 1: Imports + shared trigger helper**

Add imports; remove the local `resolveNativeLang` function and `MAX_PREGLOSS_WORDS` const (keep `MAX_HARVEST_WORDS` — it's the harvest cap, unrelated). Add one private helper near the feed actions:

```ts
import { after } from "next/server";
import { predictOpens } from "@/lib/teaching/news/predictOpens";
import { warmArticles, MAX_PREGLOSS_WORDS } from "@/lib/teaching/news/warm";
import { warmDisabled } from "@/lib/teaching/news/warmGuards";
import { resolveNativeLang } from "@/lib/teaching/nativeLang";
```

```ts
/**
 * Post-response pre-warm (Instant Learn spec §3): pick the K articles this
 * learner is most likely to open and level/gloss them in the background.
 * l1 must be resolved BEFORE after() runs (resolveNativeLang reads the request
 * locale, which is request-scoped). Best-effort; never affects the response.
 */
function scheduleFeedWarm(
  feed: FeedArticle[],
  l1: string | null,
  signals: { anchorTopic: string | null; affinityTopics: string[] },
): void {
  if (warmDisabled() || feed.length === 0) return;
  const ids = predictOpens(
    feed.map((a, i) => ({
      id: a.id,
      index: i,
      topic: a.sourceTopic ?? "",
      hasPhoto: Boolean(a.image),
    })),
    signals,
  );
  after(() => warmArticles(ids, l1));
}
```

(Verify `FeedArticle`'s photo field name — `image` per `toFeedArticle` — and that `sourceTopic` is optional on topic feeds; an empty topic simply gets no affinity bonus.)

- [ ] **Step 2: Wire the four feed actions**

In `getFeedAction` and `getFeedBundleAction`, after the feed is fetched and before the return, add (both actions already have `supabase` + `userId` in scope):

```ts
    const l1 = await resolveNativeLang(supabase, userId);
    scheduleFeedWarm(feed, l1, { anchorTopic: null, affinityTopics: [] });
```

(In `getFeedBundleAction` the feed is `feed` from the `Promise.all` destructure — schedule after the `Promise.all`, before building the bundle return.)

In `getForYouFeedAction` and `getForYouBundleAction` (which already computed `topics`):

```ts
    const l1 = await resolveNativeLang(supabase, userId);
    scheduleFeedWarm(feed, l1, {
      anchorTopic: topics.find((t) => t.anchor)?.topic ?? null,
      affinityTopics: topics.filter((t) => !t.anchor).map((t) => t.topic),
    });
```

- [ ] **Step 3: Article-open neighbor warming in `getArticleAction`**

After `const article = await getOrLevelArticle(id);` succeeds (inside the try, before the return):

```ts
    // Strongest live signal (spec §3b): while they read this, pre-warm where
    // they'll go next — prev/next neighbors + top related. l1 resolved now
    // (request-scoped), the work runs post-response.
    if (!warmDisabled()) {
      const l1 = await resolveNativeLang(supabase, userId);
      after(async () => {
        try {
          const [related, neighbors] = await Promise.all([
            getRelatedArticles(article.topic, article.level, article.language, id),
            getArticleNeighbors(id),
          ]);
          const ids = [
            neighbors.prev?.id,
            neighbors.next?.id,
            ...related.slice(0, 2).map((r) => r.id),
          ].filter((x): x is string => Boolean(x));
          await warmArticles(ids, l1);
        } catch (error) {
          console.error("[warm] neighbor warm failed", id, error);
        }
      });
    }
```

Check `getArticleNeighbors`' return shape in `feed.ts` (interface `ArticleNeighbors` — fields may be `prev`/`next` with `id` properties; adjust the field access to the real shape) and `getRelatedArticles`' element shape (`id` exists — it feeds `<Link>`s on the read page). Add `getRelatedArticles, getArticleNeighbors` to the existing `@/lib/teaching/news/feed` import in teaching.ts.

- [ ] **Step 4: `glossArticleAction` — constant import only**

Leave `glossArticleAction`'s body unchanged except: delete the local `MAX_PREGLOSS_WORDS` const (~line 627) and import it from `@/lib/teaching/news/warm` instead. Do NOT restructure the action onto `ensureArticleGlosses` — the action's inline pipeline and `ensureArticleGlosses` are intentionally parallel (both write the same `body.glosses[langKey]` cache, so they converge; routing the action through the helper would double-fetch the gloss source for its saved-status words list). Add a one-line comment above the action's translate block: `// Same pipeline as warm.ts ensureArticleGlosses — both converge on body.glosses[langKey].`

- [ ] **Step 5: Type-check + build**

Run: `npx tsc --noEmit` then `npm run build` (dev server stopped). Expected: green. Common failures: `resolveNativeLang` import path; `FeedArticle.sourceTopic` optionality (use `?? ""`).

- [ ] **Step 6: Commit**

```bash
git add src/actions/teaching.ts
git commit -m "feat(learn): predictive article pre-warm on feed serve + article open"
```

---

### Task 7: Daily cron — anchor-topic warm for active learners

**Files:**
- Create: `src/app/api/learn/warm/route.ts`
- Modify: `vercel.json` (add the second cron)
- Modify: `src/middleware.ts` (add `/api/learn/warm` to the public prefixes, exactly like `/api/push/dispatch`)

**Interfaces:**
- Consumes: `getFeed` from feed (bank-first now), `warmArticles`, `warmDisabled`, `deriveForYouTopics`, `predictOpens`; `CRON_SECRET` env (already set for push dispatch).
- Produces: `GET /api/learn/warm` returning `{ ok, users, warmed }`.

- [ ] **Step 1: The route**

```ts
// src/app/api/learn/warm/route.ts
import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getFeed } from "@/lib/teaching/news/feed";
import { warmArticles } from "@/lib/teaching/news/warm";
import { warmDisabled } from "@/lib/teaching/news/warmGuards";
import { predictOpens } from "@/lib/teaching/news/predictOpens";

// Instant Learn cron topper (spec §5): once daily (Vercel Hobby caps crons at
// once/day — an hourly schedule is REJECTED at deploy and silently produces no
// deployment), refresh each recently-active learner's anchor-topic feed and
// pre-warm its top items at their level/content-language/L1, so even the day's
// first visit is instant. Public to middleware; enforces CRON_SECRET here.
// Crons run on PRODUCTION only; on a preview, call manually with the secret.

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const ACTIVE_DAYS = 7;
const USER_CAP = 20; // bounded run; budget + locks bound spend further
const WARM_PER_USER = 3;

interface ProfRow {
  id: string;
  cefr_level: string | null;
  native_language: string | null;
  ui_language: string | null;
  preferences: { learn?: { topic?: string; contentLanguage?: string } } | null;
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    const auth = req.headers.get("authorization");
    if (auth !== `Bearer ${secret}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }
  if (warmDisabled()) return NextResponse.json({ ok: true, disabled: true });

  const admin = createAdminClient();
  const sinceIso = new Date(Date.now() - ACTIVE_DAYS * 24 * 60 * 60 * 1000).toISOString();

  // Recently-active learners (any teaching session in the window), deduped.
  const { data: sessions } = await admin
    .from("teaching_sessions")
    .select("user_id, created_at")
    .gte("created_at", sinceIso)
    .order("created_at", { ascending: false })
    .limit(500)
    .returns<{ user_id: string; created_at: string }[]>();
  const userIds = [...new Set((sessions ?? []).map((s) => s.user_id))].slice(0, USER_CAP);

  let warmed = 0;
  for (const userId of userIds) {
    try {
      const { data: prof } = await admin
        .from("profiles")
        .select("id, cefr_level, native_language, ui_language, preferences")
        .eq("id", userId)
        .maybeSingle<ProfRow>();
      const anchor = prof?.preferences?.learn?.topic?.trim();
      if (!anchor) continue;
      const level = prof?.cefr_level?.trim() || "B1";
      const language = prof?.preferences?.learn?.contentLanguage?.trim() || "en";
      // Cron has no request locale — native_language then non-en ui_language.
      const l1 =
        prof?.native_language?.trim() ||
        (prof?.ui_language && prof.ui_language.trim() !== "en" ? prof.ui_language.trim() : null);

      // Bank-first getFeed; when the bank is thin the cold path runs HERE, in
      // the cron, off any user's clock. (after() also works in route handlers,
      // so getFeed's own staleness top-up still fires when the feed is merely
      // stale-but-viable.)
      const feed = await getFeed(anchor, level, language);
      if (feed.length === 0) continue;
      const ids = predictOpens(
        feed.map((a, i) => ({ id: a.id, index: i, topic: a.sourceTopic ?? "", hasPhoto: Boolean(a.image) })),
        { anchorTopic: anchor, affinityTopics: [] },
        WARM_PER_USER,
      );
      await warmArticles(ids, l1); // synchronous here — the cron IS the background
      warmed += ids.length;
    } catch (error) {
      console.error("[warm] cron user failed", userId, error);
    }
  }

  return NextResponse.json({ ok: true, users: userIds.length, warmed });
}
```

Verify the `teaching_sessions` column that carries the timestamp (`created_at` — check `supabase/migrations/0032_*.sql`; if it's named differently, adjust). Verify `FeedArticle.image` and `sourceTopic` field names against `src/lib/teaching/feedTypes.ts`.

- [ ] **Step 2: vercel.json + middleware**

`vercel.json` (daily; Hobby rejects sub-daily schedules at deploy-config validation — silently NO deployment gets created):

```json
{
  "crons": [
    { "path": "/api/push/dispatch", "schedule": "0 17 * * *" },
    { "path": "/api/learn/warm", "schedule": "0 4 * * *" }
  ]
}
```

`src/middleware.ts`: find the `publicPrefixes` array containing `/api/push/dispatch` and add `/api/learn/warm` beside it, same style.

- [ ] **Step 3: Type-check + build + commit**

Run: `npx tsc --noEmit`; `npm run build` (dev server stopped). Then:

```bash
git add src/app/api/learn/warm/route.ts vercel.json src/middleware.ts
git commit -m "feat(learn): daily anchor-topic warm cron"
```

- [ ] **Step 4: Manual probe (orchestrator, after deploy)**

On the preview: `curl -H "Authorization: Bearer <CRON_SECRET>" https://<preview>/api/learn/warm` → expect `{ ok: true, users: N, warmed: M }`. Confirm `leveled_articles` rows for the anchor topic gained `body.leveled` (`select id, (body->'leveled') is not null as leveled from leveled_articles where topic = '<anchor>' order by created_at desc limit 10`).

---

### Task 8: End-to-end verification + ship

**Files:** none (verification only)

- [ ] **Step 1: Whole-tree gates**

`npx tsc --noEmit` clean; `npm run build` green (dev server stopped); `npm run i18n:check` (should be untouched — no new UI strings anywhere in this plan).

- [ ] **Step 2: Push + preview**

`git push` (branch `feat/item-bank`). Wait for the Vercel deployment to be READY (`list_deployments` → newest for the branch, poll `readyState`).

- [ ] **Step 3: Live E2E on the preview** (login `test@nexuswork.app` / `NexusDemo2026!`)

1. **Stale feed instant:** open `/learn`, search a topic fetched earlier (>1h ago) — feed renders with no generation wait. Runtime logs (`get_runtime_logs`, filter by this deployment) show the `POST /learn` 200 fast, and no `[warm]` errors.
2. **Warm-on-serve:** within ~1 min of the feed serve, Supabase shows `warm_locks` rows `article:%` and the top feed articles' rows gain `body.leveled` + `body.glosses` for the test user's L1 — before anyone opened them.
3. **Instant open:** tap the hero — the reader appears without the kangaroo generation wait (only the normal route load).
4. **Neighbor warm:** after opening an article, its prev/next rows gain `body.leveled`.
5. **Budget/kill switch spot check:** `select * from warm_budget;` shows today's count growing; setting `DISABLE_LEARN_WARM=1` (env, next deploy) would stop it — verify only if convenient.
6. **Cron probe:** the manual `curl` from Task 7 Step 4.

- [ ] **Step 4: Report** — summarize serve latencies (before/after), warm counts, budget consumption; flag `LEARN_WARM_DAILY_LIMIT` tuning if the default 300 looks wrong for real traffic.
