# Vocabulary Pipeline Tier-1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.
>
> This repo has NO test runner (`npm run dev` / `npm run build` / `npx tsc --noEmit` only — see `.claude/CLAUDE.md`). "Run the test" steps below mean: run the stated tsc/build/probe command and read its output, not pytest/jest.

**Goal:** Fix the `new → learning → known` vocabulary pipeline's false-positive promotion, add a user-configurable daily save limit, surface due-for-review words in the reading feed, and give "unknown" (passively-harvested) words real visibility on the Vocabulary tab, Dashboard, and Study Plan page.

**Architecture:** All changes ride the existing `word_knowledge` table and Personal Language Graph seam (`src/lib/teaching/graph/*`, `src/actions/teaching.ts`). One additive migration adds two columns (`save_taps`, `learning_started_at`); no new tables. The reading feed, speaking-practice conversation seed, Vocabulary tab, Dashboard, and Study Plan page all consume the SAME `getVocabularyAction`/`getDueReviewsAction`/`saveWordAction` surface — no parallel vocab systems.

**Tech Stack:** Next.js 15 App Router, Supabase (Postgres + RLS), TypeScript, Zod, next-intl.

## Global Constraints

- Push only to `feat/item-bank` (this repo's standing active branch — see `.claude/CLAUDE.md` "Never do").
- No test runner exists — verify every task with `npx tsc --noEmit` (fast) and `npm run build` (before the final commit of the plan). Pure logic gets a throwaway `active/probe-*.mjs` node script per this repo's established "node-probe" convention, not a test file.
- RLS: `word_knowledge`'s existing `for all` policy (`(select auth.uid()) = user_id`) already covers the two new columns — no policy change needed.
- Every new/changed `preferences` key MUST be declared in `preferencesSchema` (`src/lib/profile/types.ts`) — zod strips undeclared keys on every Settings save (documented gotcha in this repo).
- i18n: this app uses next-intl with 4 locale catalogs (`en`, `ro`, `es`, `fr`) under `messages/<locale>/<namespace>.json`. Every new UI string needs a real English value added to `en` AND the same English text copied into `ro`/`es`/`fr` (placeholder-then-translate — this repo's own established pattern for keeping `npm run i18n:check` green mid-build; translation-quality pass happens later, out of scope here).
- Commit messages end with the `Co-Authored-By: Claude` trailer per this repo's git convention (see `.claude/CLAUDE.md`).
- Never touch `promoteExposedWords`'s RLS/table scope beyond what's specified — it must stay isolated from exam-prep (`mode='exam'` history is never read by this pipeline).

---

## File Map

| File | Change |
|---|---|
| `supabase/migrations/0044_word_knowledge_intent.sql` | new — `save_taps`, `learning_started_at` columns + index |
| `src/lib/profile/types.ts` | add `learn.dailySaveLimit` to `preferencesSchema` |
| `src/lib/teaching/feedTypes.ts` | add `DEFAULT_DAILY_SAVE_LIMIT`, `UnknownWord` type |
| `src/lib/teaching/graph/frequency.ts` | new — bundled auto-known English word list |
| `src/lib/teaching/graph/knownWords.ts` | fix `promoteExposedWords`; rewrite `saveWord` (2-tap + daily limit); add `getUnknownWords` |
| `src/actions/teaching.ts` | thread `now`/limit into `promoteExposedWords`/`saveWord` calls; wire `getUnknownWords` into `getVocabularyAction`; filter harvest candidates through the frequency floor |
| `src/components/learn/ArticleReader.tsx` | 2-tap save UX; due-word set; limit-reached notice |
| `src/components/learn/reader/GlossedText.tsx` | `due` marker on `GlossContext` + token rendering |
| `src/components/learn/VocabularyTab.tsx` | new "Words to learn" (unknown) section |
| `src/components/SettingsForm.tsx` | new Vocabulary section with the daily-limit input |
| `src/components/dashboard/VocabSnapshotCard.tsx` | new — reused on Dashboard + Study Plan |
| `src/app/(app)/dashboard/page.tsx` | wire in `VocabSnapshotCard` |
| `src/app/(app)/dashboard/plan/page.tsx` | wire in `VocabSnapshotCard` |
| `messages/{en,ro,es,fr}/{settings,learn,dashboard}.json` | new keys (English placeholder for ro/es/fr) |

**Already correctly wired, no change needed (verified by reading the code, do not rebuild):**
- Speaking-practice recasts already invite due words: `src/actions/teachingConversation.ts:40-49` calls `getDueReviews(supabase, userId, new Date(), 6)` and passes up to 3 due words into `buildConversationSeed` (`src/lib/teaching/conversation/seed.ts`), which steers the examiner persona toward them. This fully satisfies the "surface due words in speaking practice" half of the debate's recommendation — only the reading-feed half (Task 6 below) is net-new.
- `WarmRetrieval.tsx` already asks the learner to recall the English from the L1 gloss (tap-to-reveal + self-grade), not multiple-choice — the debate's "reject MCQ for the active-recall gate" concern is already satisfied by the existing review UI. No new quiz UI is being built; Task 5 fixes the code path that was bypassing this UI entirely.
- `VocabularyTab.tsx` ALREADY has a "review today" banner (the due-words chip strip + the `/learn/review` CTA button, gated on `horizon.dueCount > 0`) — the user's ask to add "review today" to the Vocab tab is already met by existing code; Task 9 only adds the separate unknown-words section alongside it. Dashboard and Study Plan page have NO vocab-review surface at all today — those are the genuinely new work (Tasks 10-11).
- Status is already shown as plain info (colored text labels: "New"/"Learning"/"Known"), never a badge/points/streak-for-vocab — the debate's "information, not reward" item (1f) needs no change.

---

### Task 1: Migration — `save_taps` + `learning_started_at`

**Files:**
- Create: `supabase/migrations/0044_word_knowledge_intent.sql`

**Interfaces:**
- Produces: `word_knowledge.save_taps int not null default 0`, `word_knowledge.learning_started_at timestamptz` (nullable) — consumed by Task 5 (`saveWord`) and Task 4 (`promoteExposedWords`).

- [ ] **Step 1: Write the migration**

```sql
-- 0044 — Vocabulary pipeline tier-1: track explicit-save intent (save_taps, so a
-- single curiosity tap never promotes a word) and when a word actually entered
-- active learning (learning_started_at, so the daily save limit counts real
-- promotions, not passive harvest inserts). ADDITIVE, idempotent. The existing
-- "Users manage own word knowledge" FOR ALL policy already covers these columns —
-- no RLS change needed. Apply live via the Supabase MCP and verify.

alter table public.word_knowledge
  add column if not exists save_taps int not null default 0,
  add column if not exists learning_started_at timestamptz;

-- The daily-save-limit count filters word_knowledge by (user_id, learning_started_at >= today).
create index if not exists word_knowledge_user_learning_started_idx
  on public.word_knowledge (user_id, learning_started_at);

notify pgrst, 'reload schema';
```

- [ ] **Step 2: Apply the migration to the live DB**

Use the Supabase MCP `apply_migration` tool (name: `word_knowledge_intent`, the SQL above) against this project. Do NOT hand-run psql — this repo's convention is the Supabase MCP for all live-DB changes.

- [ ] **Step 3: Verify live**

Use the Supabase MCP `list_migrations` (confirm `0044` or its live timestamp-version appears) and `execute_sql`:

```sql
select column_name, data_type, column_default
from information_schema.columns
where table_name = 'word_knowledge' and column_name in ('save_taps', 'learning_started_at');
```

Expected: two rows, `save_taps` default `0`, `learning_started_at` nullable with no default.

- [ ] **Step 4: Commit**

```bash
git add supabase/migrations/0044_word_knowledge_intent.sql
git commit -m "feat(vocab): add save_taps + learning_started_at to word_knowledge

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 2: Preferences schema — configurable daily save limit

**Files:**
- Modify: `src/lib/profile/types.ts:104-125`

**Interfaces:**
- Consumes: nothing new.
- Produces: `ProfilePreferences.learn.dailySaveLimit?: number` — consumed by Task 3 (default constant) and Task 5/6 (Settings UI, `saveWordAction`).

- [ ] **Step 1: Add the field to the `learn` preferences object**

In `src/lib/profile/types.ts`, inside the existing `learn: z.object({...}).partial().optional()` block (currently `onboarded`, `topic`, `contentLanguage`, `savedArticles`), add one field:

```ts
    learn: z
      .object({
        onboarded: z.boolean(),
        topic: z.string().max(60),
        contentLanguage: z.string().max(8),
        // User-configurable cap on new words promoted to active learning per day
        // (vocab pipeline tier-1). Undefined => DEFAULT_DAILY_SAVE_LIMIT applies.
        dailySaveLimit: z.number().int().min(1).max(50),
        savedArticles: z
          .array(
            z.object({
              id: z.string().max(80),
              title: z.string().max(300),
              source: z.string().max(120),
              image: z.string().max(600).nullable(),
              topic: z.string().max(60),
              savedAt: z.string().max(40),
            }),
          )
          .max(50),
      })
      .partial()
      .optional(),
```

(Only the new `dailySaveLimit` line is added; every other field is unchanged — the whole `learn` object stays `.partial()` so this is backward-compatible with every existing stored profile row.)

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no new errors (this is a pure additive optional zod field).

- [ ] **Step 3: Commit**

```bash
git add src/lib/profile/types.ts
git commit -m "feat(vocab): add configurable dailySaveLimit to profile preferences

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 3: Shared constant + type for the unknown-words feature

**Files:**
- Modify: `src/lib/teaching/feedTypes.ts`

**Interfaces:**
- Produces: `DEFAULT_DAILY_SAVE_LIMIT: number`, `UnknownWord` interface — consumed by Task 5 (`knownWords.ts`, `SettingsForm.tsx`, `VocabularyTab.tsx`).

- [ ] **Step 1: Add the constant and type**

In `src/lib/teaching/feedTypes.ts`, right after the existing `VocabularyStats` interface (currently ending around line 123, just before `DueReview`), add:

```ts
/** Default cap on new words promoted to active learning per day, when the
 *  learner hasn't set their own preferences.learn.dailySaveLimit. */
export const DEFAULT_DAILY_SAVE_LIMIT = 10;

/** A passively-harvested word the learner hasn't engaged with yet ("unknown" —
 *  the pipeline's `new` status), surfaced so the learner can see and act on the
 *  words their reading has actually exposed them to. */
export interface UnknownWord {
  lemma: string;
  word: string;
  timesSeen: number;
  context: string;
}
```

- [ ] **Step 2: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add src/lib/teaching/feedTypes.ts
git commit -m "feat(vocab): add DEFAULT_DAILY_SAVE_LIMIT + UnknownWord type

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 4: Frequency floor — auto-known words never enter the graph

**Files:**
- Create: `src/lib/teaching/graph/frequency.ts`
- Modify: `src/actions/teaching.ts:716-742` (`harvestArticleAction`)

**Interfaces:**
- Produces: `isAutoKnownWord(lemma: string): boolean` — consumed by `harvestArticleAction`.
- Consumes: nothing new.

- [ ] **Step 1: Write the frequency module**

Create `src/lib/teaching/graph/frequency.ts`:

```ts
// A frequency floor for English harvest (Learn feature, vocab pipeline tier-1).
// These are the ~250 highest-frequency English words — almost always already
// known by any learner who can read a leveled A2+ article. Auto-knowing them at
// harvest time means review slots and the Vocabulary tab are never spent on
// "said", "people", "world" — only on words that actually teach something.
// Deliberately narrower + denser than the closed-class STOPWORDS filter in
// words.ts (which only strips function words like "the"/"of"/"and"); this list
// also covers common CONTENT words. Pure + import-free (node-probe checkable).
// English-only for v1 — the app's Spanish/French content-language mode is a
// separate, smaller surface; extend with an es/fr list if that pipeline needs it.

export const AUTO_KNOWN_WORDS = new Set([
  "said", "says", "say", "saying", "people", "world", "time", "year", "years",
  "day", "days", "way", "ways", "thing", "things", "man", "men", "woman",
  "women", "life", "child", "children", "government", "school", "state",
  "family", "student", "students", "group", "country", "problem", "hand",
  "part", "place", "case", "week", "weeks", "company", "system", "program",
  "question", "work", "works", "working", "worked", "number", "night",
  "point", "home", "water", "room", "mother", "father", "area", "money",
  "story", "fact", "month", "months", "lot", "study", "book", "eye", "eyes",
  "job", "word", "words", "business", "issue", "side", "kind", "head",
  "house", "service", "friend", "friends", "power", "hour", "hours", "game",
  "line", "end", "member", "law", "car", "city", "community", "name",
  "president", "team", "minute", "minutes", "idea", "body", "information",
  "back", "parent", "parents", "face", "others", "level", "office", "door",
  "health", "person", "art", "war", "history", "party", "result", "change",
  "morning", "reason", "research", "girl", "guy", "moment", "air", "teacher",
  "force", "education", "foot", "boy", "age", "policy", "process", "music",
  "market", "sense", "nation", "plan", "college", "interest", "death",
  "experience", "effect", "use", "class", "control", "care", "field",
  "development", "role", "effort", "rate", "heart", "drug", "show", "leader",
  "light", "voice", "wife", "police", "mind", "price", "report", "decision",
  "son", "view", "relationship", "town", "road", "value", "model", "series",
  "action", "society", "activity", "arm", "chance", "century", "practice",
  "term", "west", "sport", "movement", "figure", "structure", "military",
  "success", "industry", "space", "condition", "material", "size", "food",
  "keep", "keeps", "keeping", "kept", "make", "makes", "making", "made",
  "get", "gets", "getting", "got", "know", "knows", "knowing", "known",
  "think", "thinks", "thinking", "thought", "take", "takes", "taking",
  "took", "taken", "see", "sees", "seeing", "saw", "seen", "come", "comes",
  "coming", "came", "want", "wants", "wanting", "wanted", "use", "uses",
  "using", "used", "find", "finds", "finding", "found", "give", "gives",
  "giving", "gave", "given", "tell", "tells", "telling", "told", "ask",
  "asks", "asking", "asked", "feel", "feels", "feeling", "felt", "try",
  "tries", "trying", "tried", "leave", "leaves", "leaving", "left", "call",
  "calls", "calling", "called", "need", "needs", "needing", "needed",
  "become", "becomes", "becoming", "became", "put", "puts", "putting",
  "mean", "means", "meaning", "meant", "let", "lets", "letting", "begin",
  "begins", "beginning", "began", "begun", "seem", "seems", "seeming",
  "seemed", "help", "helps", "helping", "helped", "talk", "talks",
  "talking", "talked", "turn", "turns", "turning", "turned", "start",
  "starts", "starting", "started", "show", "shows", "showing", "showed",
  "shown", "hear", "hears", "hearing", "heard", "play", "plays", "playing",
  "played", "run", "runs", "running", "ran", "move", "moves", "moving",
  "moved", "live", "lives", "living", "lived", "believe", "believes",
  "believing", "believed", "bring", "brings", "bringing", "brought",
  "happen", "happens", "happening", "happened", "write", "writes",
  "writing", "wrote", "written", "provide", "provides", "providing",
  "provided", "sit", "sits", "sitting", "sat", "stand", "stands",
  "standing", "stood", "lose", "loses", "losing", "lost", "pay", "pays",
  "paying", "paid", "meet", "meets", "meeting", "met", "include",
  "includes", "including", "included", "continue", "continues",
  "continuing", "continued", "set", "sets", "setting", "learn", "learns",
  "learning", "learned", "change", "changes", "changing", "changed", "lead",
  "leads", "leading", "led", "understand", "understands", "understanding",
  "understood", "watch", "watches", "watching", "watched", "follow",
  "follows", "following", "followed", "stop", "stops", "stopping",
  "stopped", "create", "creates", "creating", "created", "speak", "speaks",
  "speaking", "spoke", "spoken", "read", "reads", "reading", "allow",
  "allows", "allowing", "allowed", "add", "adds", "adding", "added",
  "spend", "spends", "spending", "spent", "grow", "grows", "growing",
  "grew", "grown", "open", "opens", "opening", "opened", "walk", "walks",
  "walking", "walked", "win", "wins", "winning", "won", "offer", "offers",
  "offering", "offered", "remember", "remembers", "remembering",
  "remembered", "love", "loves", "loving", "loved", "consider",
  "considers", "considering", "considered", "appear", "appears",
  "appearing", "appeared", "buy", "buys", "buying", "bought", "wait",
  "waits", "waiting", "waited", "serve", "serves", "serving", "served",
  "die", "dies", "dying", "died", "expect", "expects", "expecting",
  "expected", "build", "builds", "building", "built", "stay", "stays",
  "staying", "stayed", "fall", "falls", "falling", "fell", "fallen", "cut",
  "cuts", "cutting", "reach", "reaches", "reaching", "reached", "kill",
  "kills", "killing", "killed", "remain", "remains", "remaining",
  "remained", "good", "new", "first", "last", "long", "great", "little",
  "own", "other", "old", "right", "big", "high", "different", "small",
  "large", "next", "early", "young", "important", "few", "public", "bad",
  "same", "able",
]);

/** Whether a (normalized) lemma is common enough to auto-know — never harvested
 *  as `new`, so review slots go to words that actually teach the learner
 *  something. */
export function isAutoKnownWord(lemma: string): boolean {
  return AUTO_KNOWN_WORDS.has(lemma);
}
```

- [ ] **Step 2: Verify with a throwaway node probe (this repo's established pattern for pure, import-free modules)**

Create `active/probe-frequency.mjs`:

```js
import { isAutoKnownWord, AUTO_KNOWN_WORDS } from "../src/lib/teaching/graph/frequency.ts";

const assert = (cond, msg) => {
  if (!cond) throw new Error("FAIL: " + msg);
  console.log("ok:", msg);
};

assert(isAutoKnownWord("people"), '"people" is auto-known');
assert(isAutoKnownWord("said"), '"said" is auto-known');
assert(!isAutoKnownWord("gravity"), '"gravity" is NOT auto-known');
assert(!isAutoKnownWord("astronomer"), '"astronomer" is NOT auto-known');
assert(AUTO_KNOWN_WORDS.size > 200, `list has ${AUTO_KNOWN_WORDS.size} words, expected 200+`);
console.log("probe-frequency: ALL PASS");
```

Run: `node active/probe-frequency.mjs`
Expected: `probe-frequency: ALL PASS` (Node 24 type-strips the `.ts` import directly — no build step, per this repo's node-probe convention).

- [ ] **Step 3: Wire the filter into harvest**

In `src/actions/teaching.ts`, add the import near the other `graph/*` imports (top of file, alongside `import { harvestCandidates } from "@/lib/teaching/graph/harvest";`):

```ts
import { isAutoKnownWord } from "@/lib/teaching/graph/frequency";
```

Then in `harvestArticleAction` (currently):

```ts
    const candidates = harvestCandidates(src.paragraphs).slice(0, MAX_HARVEST_WORDS);
    if (candidates.length === 0) return { ok: true };
```

change to:

```ts
    const candidates = harvestCandidates(src.paragraphs)
      .filter((w) => !isAutoKnownWord(w))
      .slice(0, MAX_HARVEST_WORDS);
    if (candidates.length === 0) return { ok: true };
```

(Filtering BEFORE the `MAX_HARVEST_WORDS` slice means the cap is spent entirely on words worth learning, not partly wasted on "said"/"people".)

- [ ] **Step 4: Type-check**

Run: `npx tsc --noEmit`
Expected: no new errors.

- [ ] **Step 5: Commit**

```bash
git add src/lib/teaching/graph/frequency.ts src/actions/teaching.ts active/probe-frequency.mjs
git commit -m "feat(vocab): auto-know top-250 English words at harvest time

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 5: Fix the false-positive `promoteExposedWords` (Tier 1a — the core fix)

**Files:**
- Modify: `src/lib/teaching/graph/knownWords.ts:306-321`
- Modify: `src/actions/teaching.ts:736` (the call site)

**Interfaces:**
- Consumes: `initialSrs(now: Date): SrsState` (already imported in `knownWords.ts`).
- Produces: `promoteExposedWords(supabase, userId, now: Date): Promise<void>` — signature changes (adds `now`), so its ONE call site must be updated in the same task.

**Why:** `promoteExposedWords` currently sets `status: "known"` directly once a passively-harvested word hits `times_seen >= 4` — no recall check, ever. This is the exact "false signal" the model-chat debate converged on as the #1 fix: recognition (seeing a word 4 times) is not recall (being able to produce it). The fix routes exposure-based words through the SAME SRS rotation as an explicitly-saved word (`status: "learning"` + a fresh `srs` state) — they only become `"known"` via `gradeReview`'s existing `isGraduated` check (reps ≥ 3 AND interval ≥ 21 days), which requires passing `WarmRetrieval`'s recall check multiple times.

- [ ] **Step 1: Change the function**

In `src/lib/teaching/graph/knownWords.ts`, replace:

```ts
/**
 * Promote passively-known words: a harvested ('new') word the learner has met at
 * least EXPOSURE_KNOWN_THRESHOLD times across reading — and never needed to look
 * up or save — is treated as known. Only safe because harvest precision was
 * validated on clean leveled text first (KTD5). One bulk update.
 */
export async function promoteExposedWords(supabase: SupabaseClient, userId: string): Promise<void> {
  await supabase
    .from("word_knowledge")
    .update({ status: "known" })
    .eq("user_id", userId)
    .eq("status", "new")
    .gte("times_seen", EXPOSURE_KNOWN_THRESHOLD);
}
```

with:

```ts
/**
 * Move heavily-exposed words into active learning: a harvested ('new') word the
 * learner has met at least EXPOSURE_KNOWN_THRESHOLD times — and never needed to
 * look up or save — enters the SAME spaced-repetition rotation as an explicitly
 * saved word (status 'learning' + a fresh SRS state). It only becomes 'known'
 * once it survives real recall checks via gradeReview's isGraduated test (reps>=3
 * AND interval>=21d) — vocab pipeline tier-1: exposure alone must never silently
 * mark a word "known" (recognition != recall). One bulk update.
 */
export async function promoteExposedWords(supabase: SupabaseClient, userId: string, now: Date): Promise<void> {
  await supabase
    .from("word_knowledge")
    .update({ status: "learning", srs: initialSrs(now), learning_started_at: now.toISOString() })
    .eq("user_id", userId)
    .eq("status", "new")
    .gte("times_seen", EXPOSURE_KNOWN_THRESHOLD);
}
```

- [ ] **Step 2: Update the call site**

In `src/actions/teaching.ts`, `harvestArticleAction` currently has:

```ts
    await harvestWords(supabase, userId, items, articleId);
    // Promote words seen often enough to count as passively known (KTD5-gated).
    await promoteExposedWords(supabase, userId);
    return { ok: true };
```

change the comment + call:

```ts
    await harvestWords(supabase, userId, items, articleId);
    // Move heavily-exposed words into active review — never straight to "known"
    // (vocab pipeline tier-1: exposure alone is not proof of recall).
    await promoteExposedWords(supabase, userId, new Date());
    return { ok: true };
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors (the only call site was updated in the same step).

- [ ] **Step 4: Commit**

```bash
git add src/lib/teaching/graph/knownWords.ts src/actions/teaching.ts
git commit -m "fix(vocab): exposure alone promotes to learning, never known

Recognition (seen 4+ times) is not recall. Heavily-exposed words now enter
the same SRS rotation as an explicitly-saved word and only graduate to
'known' after passing real recall checks.

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 6: Two-tap confirm + configurable daily limit in `saveWord` (Tier 1c + 1d)

**Files:**
- Modify: `src/lib/teaching/graph/knownWords.ts:38-102` (`SaveWordInput`, `saveWord`)
- Modify: `src/actions/teaching.ts:682-707` (`saveWordAction`)

**Interfaces:**
- Consumes: `DEFAULT_DAILY_SAVE_LIMIT` (Task 3), `initialSrs` (already imported).
- Produces: `saveWord(...): Promise<{ ok: true; confirmed: boolean } | { error: string; limitReached?: boolean }>` — return shape changes; `saveWordAction`'s return shape changes to match. Consumed by Task 7 (`ArticleReader.tsx`) and the Vocabulary tab's unknown-word save button (Task 9).

**Design:** one explicit save call is curiosity; a second confirms real intent (the debate's resolution). `save_taps` (Task 1) counts calls while `status='new'`; the word promotes to `'learning'` only on the 2nd+ call. The daily limit is checked ONLY at the moment of promotion (not on every curiosity tap), and a blocked promotion still records the tap (so retrying tomorrow confirms immediately instead of resetting to square one) and returns an explicit `limitReached: true` — never a silent no-op.

- [ ] **Step 1: Rewrite `saveWord`**

In `src/lib/teaching/graph/knownWords.ts`, replace the whole `saveWord` function (currently lines 52-102) with:

```ts
export interface SaveWordResult {
  ok: true;
  /** Whether THIS call promoted the word into active learning (2nd tap), vs
   *  only recording intent (1st tap on a 'new' word). */
  confirmed: boolean;
}

const MIN_TAPS_TO_CONFIRM = 2;

async function countPromotedToday(supabase: SupabaseClient, userId: string, now: Date): Promise<number> {
  const startOfDay = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  ).toISOString();
  const { count } = await supabase
    .from("word_knowledge")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("learning_started_at", startOfDay);
  return count ?? 0;
}

/**
 * Save a word into the graph. Idempotent per (user, lemma). A word already in
 * active learning/known just bumps times_seen (unchanged behaviour). A 'new'
 * (merely harvested, or never-before-seen) word needs a SECOND explicit save
 * call before it promotes to 'learning' — one tap is curiosity, two is intent
 * (vocab pipeline tier-1d). The second (promoting) call is subject to the
 * learner's configurable daily save limit; hitting the limit still records the
 * tap (so a retry tomorrow confirms instantly) but returns limitReached: true —
 * never a silent no-op.
 */
export async function saveWord(
  supabase: SupabaseClient,
  userId: string,
  input: SaveWordInput,
  now: Date,
  dailyLimit: number,
): Promise<SaveWordResult | { error: string; limitReached?: boolean }> {
  const lemma = normalizeWord(input.lemma || input.word);
  if (!lemma) return { error: "Empty word." };
  const display = input.word.trim().slice(0, 80);
  const context = input.context?.trim().slice(0, 400) || null;
  const gloss = input.gloss?.trim() || null;

  const { data: existing } = await supabase
    .from("word_knowledge")
    .select("id, first_context, gloss, times_seen, status, save_taps")
    .eq("user_id", userId)
    .eq("lemma", lemma)
    .maybeSingle<{
      id: string;
      first_context: string | null;
      gloss: string | null;
      times_seen: number;
      status: WordStatus;
      save_taps: number;
    }>();

  // Already active: idempotent bump, no re-confirmation needed (unchanged).
  if (existing && existing.status !== "new") {
    const patch: Record<string, unknown> = {
      last_seen: now.toISOString(),
      times_seen: (existing.times_seen ?? 1) + 1,
    };
    if (gloss && !existing.gloss) patch.gloss = gloss;
    if (context && !existing.first_context) patch.first_context = context;
    const { error } = await supabase.from("word_knowledge").update(patch).eq("id", existing.id);
    if (error) return { error: error.message };
    return { ok: true, confirmed: true };
  }

  const nextTaps = (existing?.save_taps ?? 0) + 1;
  const confirming = nextTaps >= MIN_TAPS_TO_CONFIRM;

  if (confirming) {
    const promotedToday = await countPromotedToday(supabase, userId, now);
    if (promotedToday >= dailyLimit) {
      if (existing) {
        await supabase.from("word_knowledge").update({ save_taps: nextTaps }).eq("id", existing.id);
      } else {
        await supabase.from("word_knowledge").insert({
          user_id: userId,
          lemma,
          display,
          status: "new",
          gloss,
          first_context: context,
          source_article_id: input.articleId ?? null,
          save_taps: nextTaps,
        });
      }
      return { error: "Daily save limit reached.", limitReached: true };
    }
  }

  const patch: Record<string, unknown> = {
    last_seen: now.toISOString(),
    save_taps: nextTaps,
  };
  if (existing) patch.times_seen = (existing.times_seen ?? 1) + 1;
  if (gloss && !existing?.gloss) patch.gloss = gloss;
  if (context && !existing?.first_context) patch.first_context = context;
  if (confirming) {
    patch.status = "learning";
    patch.srs = initialSrs(now);
    patch.learning_started_at = now.toISOString();
  }

  if (existing) {
    const { error } = await supabase.from("word_knowledge").update(patch).eq("id", existing.id);
    if (error) return { error: error.message };
    return { ok: true, confirmed: confirming };
  }

  const { error } = await supabase.from("word_knowledge").insert({
    user_id: userId,
    lemma,
    display,
    status: confirming ? "learning" : "new",
    gloss,
    first_context: context,
    source_article_id: input.articleId ?? null,
    save_taps: nextTaps,
    ...(confirming ? { srs: initialSrs(now), learning_started_at: now.toISOString() } : {}),
  });
  if (error) return { error: error.message };
  return { ok: true, confirmed: confirming };
}
```

Also update the re-exported type list at the top of the file (currently `export type { VocabularyStats, VocabularyWord, WordStatus } from "@/lib/teaching/feedTypes";`) — no change needed there since `SaveWordResult` is a NEW local export, not re-exported from feedTypes.

- [ ] **Step 2: Update `saveWordAction`**

In `src/actions/teaching.ts`, add the import:

```ts
import { DEFAULT_DAILY_SAVE_LIMIT } from "@/lib/teaching/feedTypes";
```

Then replace the current `saveWordAction`:

```ts
/** Save a word into the learner's Personal Language Graph (idempotent per lemma). */
export async function saveWordAction(
  input: z.infer<typeof saveWordSchema>,
): Promise<{ ok: true } | { error: string }> {
  const parsed = saveWordSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid word." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    // Lemmatize so a saved word shares the canonical key with its harvested form.
    const lemmaMap = await lemmatize([parsed.data.word]);
    const lemma = lemmaMap[normalizeWord(parsed.data.word)] ?? null;
    return await saveWord(supabase, userId, { ...parsed.data, lemma });
  } catch (error) {
    return { error: safeActionError(error, "Could not save the word.") };
  }
}
```

with:

```ts
/** Save a word into the learner's Personal Language Graph (idempotent per lemma).
 *  `confirmed: false` means this was a first tap (recorded intent, not yet
 *  promoted to active learning) — the caller should invite a second tap.
 *  `limitReached: true` means the learner hit their configurable daily cap. */
export async function saveWordAction(
  input: z.infer<typeof saveWordSchema>,
): Promise<{ ok: true; confirmed: boolean } | { error: string; limitReached?: boolean }> {
  const parsed = saveWordSchema.safeParse(input);
  if (!parsed.success) return { error: "Invalid word." };
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };
    const { data: prof } = await supabase
      .from("profiles")
      .select("preferences")
      .eq("id", userId)
      .maybeSingle<{ preferences: { learn?: { dailySaveLimit?: number } } | null }>();
    const dailyLimit = prof?.preferences?.learn?.dailySaveLimit ?? DEFAULT_DAILY_SAVE_LIMIT;
    // Lemmatize so a saved word shares the canonical key with its harvested form.
    const lemmaMap = await lemmatize([parsed.data.word]);
    const lemma = lemmaMap[normalizeWord(parsed.data.word)] ?? null;
    return await saveWord(supabase, userId, { ...parsed.data, lemma }, new Date(), dailyLimit);
  } catch (error) {
    return { error: safeActionError(error, "Could not save the word.") };
  }
}
```

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: errors ONLY in `ArticleReader.tsx` (its `saveWord` callback still assumes the old `{ok:true}`-only shape) — that's expected, fixed in Task 7. Confirm no OTHER files reference the old `saveWord`/`saveWordAction` signature:

```bash
grep -rn "saveWordAction(" src --include="*.tsx" --include="*.ts"
```

Fix any other call site the same way (pass through `res.confirmed`/`res.limitReached`) before moving on — as of this plan's research, `ArticleReader.tsx` is the only caller.

- [ ] **Step 4: Commit**

```bash
git add src/lib/teaching/graph/knownWords.ts src/actions/teaching.ts
git commit -m "feat(vocab): two-tap save confirmation + configurable daily limit

One explicit save is curiosity; a second confirms intent and promotes
new->learning. The daily promotion cap now reads the learner's own
preferences.learn.dailySaveLimit instead of a hardcoded constant.

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

(This intentionally leaves `ArticleReader.tsx` red — Task 7 fixes it in the same session before any push. If you must pause between tasks, `git stash` is safer than leaving a red tree on the branch tip.)

---

### Task 7: Wire the 2-tap UX + limit copy into the reader

**Files:**
- Modify: `src/components/learn/ArticleReader.tsx` (the `saveWord` callback, ~lines 116-124, and its surrounding state)

**Interfaces:**
- Consumes: `saveWordAction` (Task 6's new return shape).
- Produces: nothing new consumed elsewhere.

- [ ] **Step 1: Add a save-notice state**

Near the other `useState` calls in `ArticleReader.tsx` (alongside `const [wordSaved, setWordSaved] = useState<Record<string, WordStatus>>({});`), add:

```ts
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
```

- [ ] **Step 2: Replace the `saveWord` callback**

Current code:

```ts
  const saveWord = useCallback(
    (id: string, word: string, sentence: string) => {
      const entry = entries[id];
      const gloss = (typeof entry === "object" && entry ? entry.gloss : null) ?? glosses[word] ?? "";
      setWordSaved((prev) => ({ ...prev, [word]: prev[word] ?? "learning" }));
      void saveWordAction({ word, gloss: gloss || null, context: sentence, articleId });
    },
    [glosses, entries, articleId],
  );
```

Replace with:

```ts
  const saveWord = useCallback(
    (id: string, word: string, sentence: string) => {
      const entry = entries[id];
      const gloss = (typeof entry === "object" && entry ? entry.gloss : null) ?? glosses[word] ?? "";
      setSaveNotice(null);
      void saveWordAction({ word, gloss: gloss || null, context: sentence, articleId }).then((res) => {
        if ("error" in res) {
          if (res.limitReached) setSaveNotice(t("reader.limitReached"));
          return;
        }
        if (res.confirmed) {
          setWordSaved((prev) => ({ ...prev, [word]: "learning" }));
        } else {
          setSaveNotice(t("reader.tapAgainToSave"));
        }
      });
    },
    [glosses, entries, articleId, t],
  );
```

- [ ] **Step 3: Render the notice**

Find where `glossCtx` is built (the object with `onSave: saveWord`) and locate the JSX right below it (the article body render). Add a small dismissible strip directly above the article content, e.g. right before the first `<GlossedText>`/block-rendering usage:

```tsx
      {saveNotice && (
        <p className="mb-4 rounded-full border border-[#C18C5D]/40 bg-[#C18C5D]/[0.08] px-4 py-2 text-center text-sm font-semibold text-[#8a6540]">
          {saveNotice}
        </p>
      )}
```

(Match this JSX's exact insertion point to the actual block-rendering loop in the file — insert immediately before it, inside the same parent element the blocks render into.)

- [ ] **Step 4: Add the two new translation keys (English baseline)**

In `messages/en/learn.json`, inside the existing `reader` namespace (alongside `saved`, `saveWord`, `more`), add:

```json
    "tapAgainToSave": "Tap the word again to save it",
    "limitReached": "You've hit today's save limit — this word will be ready to save tomorrow"
```

Copy the SAME English text into `messages/ro/learn.json`, `messages/es/learn.json`, `messages/fr/learn.json` under the same `reader.tapAgainToSave` / `reader.limitReached` path (placeholder-then-translate, per Global Constraints).

- [ ] **Step 5: Verify i18n parity + type-check**

Run: `npm run i18n:check`
Expected: no missing-key errors.

Run: `npx tsc --noEmit`
Expected: no errors (this was the file left red by Task 6).

- [ ] **Step 6: Manual smoke check**

Run: `npm run dev` (background, log to `./active/dev-server.log`), open an article in `/learn`, tap an unsaved word's "Save" button once (expect the `tapAgainToSave` notice, no checkmark), tap it again (expect the checkmark + `saved` label). Stop the dev server after.

- [ ] **Step 7: Commit**

```bash
git add src/components/learn/ArticleReader.tsx messages/en/learn.json messages/ro/learn.json messages/es/learn.json messages/fr/learn.json
git commit -m "feat(vocab): wire two-tap save confirmation into the reader

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 8: Due-word markers in the reading feed (Tier 1e, reading half)

**Files:**
- Modify: `src/components/learn/reader/GlossedText.tsx` (`GlossContext`, token render)
- Modify: `src/components/learn/ArticleReader.tsx` (fetch due reviews, build the due set, pass into `glossCtx`)

**Interfaces:**
- Consumes: `getDueReviewsAction()` (already exists, `src/actions/teaching.ts`).
- Produces: `GlossContext.due: Record<string, boolean>` — new field, consumed only inside `GlossedText.tsx`.

- [ ] **Step 1: Add `due` to `GlossContext`**

In `src/components/learn/reader/GlossedText.tsx`, add one field to the interface:

```ts
export interface GlossContext {
  glosses: Record<string, string>;
  saved: Record<string, WordStatus>;
  due: Record<string, boolean>;
  active: ActiveWord | null;
  entries: Record<string, WordEntry | "loading" | null>;
  statusLabel: Record<WordStatus, string>;
  savedLabel: string;
  saveLabel: string;
  moreLabel: string;
  openWord: (id: string, word: string, sentence: string, flip: boolean) => void;
  onSave: (id: string, word: string, sentence: string) => void;
  onRetry: (id: string, word: string, sentence: string) => void;
}
```

- [ ] **Step 2: Mark due words in the token render**

In the same file, the token `<button>` currently is:

```tsx
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  const r = e.currentTarget.getBoundingClientRect();
                  const flip = r.bottom > window.innerHeight * 0.62;
                  ctx.openWord(id, word, s.sentence, flip);
                }}
                className={cn("reader-word", "reader-word--plain", open && "bg-[#5D7052]/12")}
              >
                {tok.text}
              </button>
```

Change the `className` line to also react to `ctx.due[word]` (a subtle dotted underline distinct from the existing plain tap cue — reuses the app's existing `.reader-word--plain` faint-cue pattern, adds one more tier):

```tsx
                className={cn(
                  "reader-word",
                  "reader-word--plain",
                  ctx.due[word] && "reader-word--due",
                  open && "bg-[#5D7052]/12",
                )}
```

- [ ] **Step 3: Add the `.reader-word--due` style**

In `src/app/globals.css`, near the existing `.reader-word--plain` rule (grep for it to find the exact spot), add:

```css
.reader-word--due {
  text-decoration: underline;
  text-decoration-style: dotted;
  text-decoration-color: #c18c5d;
  text-underline-offset: 3px;
}
```

- [ ] **Step 4: Source `due` in `ArticleReader.tsx`**

Locate the existing effect that calls `glossArticleAction(articleId)` (grep `glossArticleAction(articleId)` in the file to find it — it sets `wordSaved` via `setWordSaved(Object.fromEntries(...))`, per the comment "Pre-glossed words + saved statuses (loaded once on open...)"). Add a sibling fetch in the SAME effect, matching the existing `Promise.all([getVocabularyAction(), getDueReviewsAction()])` pattern already used in `VocabularyTab.tsx`:

```ts
import { getDueReviewsAction } from "@/actions/teaching";
```

Add a new state:

```ts
  const [dueWords, setDueWords] = useState<Record<string, boolean>>({});
```

In the existing gloss-loading effect, change the single `glossArticleAction(articleId).then(...)` call to a `Promise.all`:

```ts
    Promise.all([glossArticleAction(articleId), getDueReviewsAction()]).then(([res, dueRes]) => {
      // ...existing res handling (glosses, wordSaved) stays exactly as-is...
      if (!("error" in dueRes)) {
        const dueSet: Record<string, boolean> = {};
        for (const r of dueRes.reviews) dueSet[normalizeWord(r.lemma)] = true;
        setDueWords(dueSet);
      }
    });
```

(Match this to the EXACT existing effect shape in the file — the goal is: keep every existing line handling `res` unchanged, add the `getDueReviewsAction()` promise alongside it, and set `dueWords` from its result. Import `normalizeWord` from `@/lib/teaching/words` if not already imported in this file.)

- [ ] **Step 5: Pass `due` into `glossCtx`**

Where `glossCtx` is built:

```ts
  const glossCtx: GlossContext = {
    glosses,
    saved: wordSaved,
    due: dueWords,
    active,
    ...
```

- [ ] **Step 6: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors.

- [ ] **Step 7: Manual smoke check**

Run: `npm run dev`, open `/learn/review` with at least one due word (or wait for one via the existing SRS flow), then open an article that contains that word — confirm the dotted underline appears and tapping it opens the gloss bubble as normal. Stop the dev server after.

- [ ] **Step 8: Commit**

```bash
git add src/components/learn/reader/GlossedText.tsx src/components/learn/ArticleReader.tsx src/app/globals.css
git commit -m "feat(vocab): mark due-for-review words inside the reading feed

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 9: Surface unknown ("new") words on the Vocabulary tab

**Files:**
- Modify: `src/lib/teaching/graph/knownWords.ts` (new `getUnknownWords`)
- Modify: `src/actions/teaching.ts` (`getVocabularyAction` return shape)
- Modify: `src/components/learn/VocabularyTab.tsx` (new "Words to learn" section)

**Interfaces:**
- Consumes: `UnknownWord` (Task 3).
- Produces: `getUnknownWords(supabase, userId, limit?): Promise<{ words: UnknownWord[]; totalCount: number }>`; `getVocabularyAction()`'s success return gains an `unknown: { words: UnknownWord[]; totalCount: number }` field.

- [ ] **Step 1: Add `getUnknownWords`**

In `src/lib/teaching/graph/knownWords.ts`, add near `getGraphStats`:

```ts
/**
 * A capped preview of passively-harvested but not-yet-engaged ("new"/unknown)
 * words, most-seen first — the words worth learning next, surfaced instead of
 * hidden (vocab pipeline tier-1: shift emphasis onto the unknown bucket). Never
 * the full harvest (could be hundreds); `totalCount` tells the learner how many
 * more are waiting.
 */
export async function getUnknownWords(
  supabase: SupabaseClient,
  userId: string,
  limit = 24,
): Promise<{ words: UnknownWord[]; totalCount: number }> {
  const [{ data }, { count }] = await Promise.all([
    supabase
      .from("word_knowledge")
      .select("lemma, display, times_seen, first_context")
      .eq("user_id", userId)
      .eq("status", "new")
      .order("times_seen", { ascending: false })
      .limit(limit)
      .returns<{ lemma: string; display: string | null; times_seen: number; first_context: string | null }[]>(),
    supabase
      .from("word_knowledge")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("status", "new"),
  ]);
  return {
    words: (data ?? []).map((r) => ({
      lemma: r.lemma,
      word: r.display ?? r.lemma,
      timesSeen: r.times_seen,
      context: r.first_context ?? "",
    })),
    totalCount: count ?? 0,
  };
}
```

Add the import at the top of the file: `import type { ..., UnknownWord } from "@/lib/teaching/feedTypes";` (extend the existing type-only import line rather than adding a second one).

- [ ] **Step 2: Wire into `getVocabularyAction`**

In `src/actions/teaching.ts`, add `getUnknownWords` to the import list from `knownWords`, then change:

```ts
export async function getVocabularyAction(): Promise<
  { words: VocabularyWord[]; stats: VocabularyStats; horizon: VocabHorizonData } | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const [vocab, graph, dueCount] = await Promise.all([
      getVocabulary(supabase, userId),
      getGraphStats(supabase, userId),
      getDueReviewCount(supabase, userId, new Date()),
    ]);
    const horizon = computeHorizon({
      wordsKnown: graph.known,
      learning: graph.learning,
      exposed: graph.exposed,
      dueCount,
    });
    return { words: vocab.words, stats: vocab.stats, horizon };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your words.") };
  }
}
```

to:

```ts
export async function getVocabularyAction(): Promise<
  | { words: VocabularyWord[]; stats: VocabularyStats; horizon: VocabHorizonData; unknown: { words: UnknownWord[]; totalCount: number } }
  | { error: string }
> {
  try {
    const supabase = await createClient();
    const { data: claimsData } = await supabase.auth.getClaims();
    const userId = claimsData?.claims.sub;
    if (!userId) return { error: "Unauthorized" };

    const [vocab, graph, dueCount, unknown] = await Promise.all([
      getVocabulary(supabase, userId),
      getGraphStats(supabase, userId),
      getDueReviewCount(supabase, userId, new Date()),
      getUnknownWords(supabase, userId),
    ]);
    const horizon = computeHorizon({
      wordsKnown: graph.known,
      learning: graph.learning,
      exposed: graph.exposed,
      dueCount,
    });
    return { words: vocab.words, stats: vocab.stats, horizon, unknown };
  } catch (error) {
    return { error: safeActionError(error, "Could not load your words.") };
  }
}
```

Also add `UnknownWord` to the existing `feedTypes` type-only import list in this file.

- [ ] **Step 3: Render the section in `VocabularyTab.tsx`**

Add local state and load it alongside the existing data:

```ts
  const [unknown, setUnknown] = useState<{ words: UnknownWord[]; totalCount: number }>({ words: [], totalCount: 0 });
```

In the existing `useEffect`, the current code is:

```ts
    Promise.all([getVocabularyAction(), getDueReviewsAction()]).then(([vocabRes, dueRes]) => {
      if (cancelled) return;
      if (!("error" in vocabRes)) {
        setWords(vocabRes.words);
        setStats(vocabRes.stats);
        setHorizon(vocabRes.horizon);
      }
      if (!("error" in dueRes)) setDueReviews(dueRes.reviews);
      setLoading(false);
    });
```

change to also capture `unknown`:

```ts
    Promise.all([getVocabularyAction(), getDueReviewsAction()]).then(([vocabRes, dueRes]) => {
      if (cancelled) return;
      if (!("error" in vocabRes)) {
        setWords(vocabRes.words);
        setStats(vocabRes.stats);
        setHorizon(vocabRes.horizon);
        setUnknown(vocabRes.unknown);
      }
      if (!("error" in dueRes)) setDueReviews(dueRes.reviews);
      setLoading(false);
    });
```

Add a save handler + import:

```ts
import { getDueReviewsAction, getVocabularyAction, saveWordAction } from "@/actions/teaching";
import type { DueReview, UnknownWord, VocabHorizonData, VocabularyStats, VocabularyWord, WordStatus } from "@/lib/teaching/feedTypes";
```

```ts
  const saveUnknown = (w: UnknownWord) => {
    void saveWordAction({ word: w.word, context: w.context || undefined }).then((res) => {
      if (!("error" in res) && res.confirmed) {
        setUnknown((prev) => ({
          words: prev.words.filter((x) => x.lemma !== w.lemma),
          totalCount: Math.max(0, prev.totalCount - 1),
        }));
      }
    });
  };
```

Render a new section right after the "due today" banner block (`{dueReviews.length > 0 && (...)}`) and before the search/filter row:

```tsx
      {unknown.words.length > 0 && (
        <div className="rounded-[1.25rem] border border-[#DED8CF]/70 bg-[#FEFEFA] p-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A6A192]">{t("vocab.unknownTitle")}</p>
            {unknown.totalCount > unknown.words.length && (
              <span className="text-xs font-semibold text-[#A6A192]">
                {t("vocab.unknownMore", { count: unknown.totalCount - unknown.words.length })}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#78786C]">{t("vocab.unknownHint")}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {unknown.words.map((w) => (
              <button
                key={w.lemma}
                type="button"
                onClick={() => saveUnknown(w)}
                className="rounded-full border border-[#DED8CF] bg-white/60 px-3 py-1.5 text-sm font-semibold text-[#45403A] transition-colors hover:border-[#5D7052] hover:text-[#5D7052]"
              >
                {w.word}
              </button>
            ))}
          </div>
        </div>
      )}
```

Note: `unknown.words.length > 0` gates the section, so the existing `words.length === 0 && horizon.dueCount === 0` empty-state check (line ~101) is now incomplete — a brand-new learner with zero explicit saves but some passively-harvested unknown words would previously see `VocabEmpty`. Update that condition to:

```ts
  if (loading) return <VocabSkeleton />;
  if (words.length === 0 && horizon.dueCount === 0 && unknown.words.length === 0) return <VocabEmpty />;
```

- [ ] **Step 4: Add translation keys**

In `messages/en/learn.json`, inside the existing `vocab` namespace, add:

```json
    "unknownTitle": "Words you've met",
    "unknownHint": "Seen while reading — tap twice to start learning one",
    "unknownMore": "+{count} more"
```

Copy the same English text into `ro`/`es`/`fr` `learn.json` under `vocab.unknownTitle` / `vocab.unknownHint` / `vocab.unknownMore`.

- [ ] **Step 5: Type-check + i18n parity**

Run: `npx tsc --noEmit` — expect no errors.
Run: `npm run i18n:check` — expect no missing-key errors.

- [ ] **Step 6: Manual smoke check**

Run: `npm run dev`, open `/learn` → Vocabulary tab, confirm the "Words you've met" section renders (read an article first if it's empty, to harvest some words), tap a chip twice, confirm it disappears from Unknown and (after a manual refresh) appears in the main learning list. Stop the dev server after.

- [ ] **Step 7: Commit**

```bash
git add src/lib/teaching/graph/knownWords.ts src/actions/teaching.ts src/components/learn/VocabularyTab.tsx messages/en/learn.json messages/ro/learn.json messages/es/learn.json messages/fr/learn.json
git commit -m "feat(vocab): surface unknown (new-status) words on the Vocabulary tab

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 10: Dashboard vocab snapshot card

**Files:**
- Create: `src/components/dashboard/VocabSnapshotCard.tsx`
- Modify: `src/app/(app)/dashboard/page.tsx`

**Interfaces:**
- Consumes: `getVocabularyAction()` (Task 9's extended return type is a superset, no break), `VocabHorizonData`, `VocabularyStats`.
- Produces: `<VocabSnapshotCard horizon={...} stats={...} />` — reused as-is in Task 11 (Study Plan page).

- [ ] **Step 1: Create the component**

```tsx
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Card } from "@/components/ui/Card";
import type { VocabHorizonData, VocabularyStats } from "@/lib/teaching/feedTypes";

// A compact, honest vocab summary — reused on the Dashboard and the Study Plan
// page (vocab pipeline tier-1: give vocabulary real visibility outside the Learn
// section, without duplicating the Vocabulary tab's full detail).

export async function VocabSnapshotCard({
  horizon,
  stats,
}: {
  horizon: VocabHorizonData;
  stats: VocabularyStats;
}) {
  const t = await getTranslations("dashboard.vocab");
  return (
    <Card shapeIndex={4} className="px-6 py-6">
      <p className="eyebrow mb-2">{t("eyebrow")}</p>
      <h2 className="font-display text-2xl font-bold text-[#2C2C24]">{t("title")}</h2>
      <div className="mt-4 flex flex-wrap gap-5">
        <Stat value={horizon.wordsKnown} label={t("known")} />
        <Stat value={horizon.learning} label={t("learning")} />
        <Stat value={`+${stats.thisWeek}`} label={t("thisWeek")} />
      </div>
      {horizon.dueCount > 0 ? (
        <Link href="/learn/review" className="submit-btn mt-5">
          {t("reviewDue", { count: horizon.dueCount })}
        </Link>
      ) : (
        <Link href="/learn" className="begin-button mt-5">
          {t("keepReading")}
        </Link>
      )}
    </Card>
  );
}

function Stat({ value, label }: { value: string | number; label: string }) {
  return (
    <div>
      <p className="font-display text-xl font-bold leading-none text-[#2C2C24]">{value}</p>
      <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[#A6A192]">{label}</p>
    </div>
  );
}
```

- [ ] **Step 2: Wire into the Dashboard**

In `src/app/(app)/dashboard/page.tsx`, add the import:

```ts
import { VocabSnapshotCard } from "@/components/dashboard/VocabSnapshotCard";
import { getVocabularyAction } from "@/actions/teaching";
```

Change the data-fetch `Promise.all`:

```ts
  const [focus, diag, summary, pacing] = await Promise.all([
    getStudyFocus(viewedExam),
    getDiagnostics(viewedExam),
    getDashboardSummary(viewedExam),
    getPacing(viewedExam),
  ]);
```

to:

```ts
  const [focus, diag, summary, pacing, vocab] = await Promise.all([
    getStudyFocus(viewedExam),
    getDiagnostics(viewedExam),
    getDashboardSummary(viewedExam),
    getPacing(viewedExam),
    getVocabularyAction(),
  ]);
```

Add a new `Section` right after the "adaptive next step" section (after the `<Section maxWidth="2xl" spacing="sm">...DoThisNextCard/LooseEndCard...</Section>` block, before the `{diag.hasData ? (` branch) — this makes the card visible even for a learner with no exam-diagnostics data yet:

```tsx
      {!("error" in vocab) && (vocab.horizon.wordsKnown > 0 || vocab.horizon.learning > 0 || vocab.unknown.words.length > 0) ? (
        <Section maxWidth="2xl" spacing="sm">
          <VocabSnapshotCard horizon={vocab.horizon} stats={vocab.stats} />
        </Section>
      ) : null}
```

- [ ] **Step 3: Add translation keys**

In `messages/en/dashboard.json`, add a new top-level `vocab` namespace (sibling to the existing `home`/`diagnostics`/`plan` namespaces):

```json
  "vocab": {
    "eyebrow": "Vocabulary",
    "title": "Your words",
    "known": "Known",
    "learning": "Learning",
    "thisWeek": "This week",
    "reviewDue": "Review {count} words",
    "keepReading": "Keep reading"
  }
```

Copy the same English block into `messages/ro/dashboard.json`, `messages/es/dashboard.json`, `messages/fr/dashboard.json`.

- [ ] **Step 4: Type-check + i18n parity**

Run: `npx tsc --noEmit` — expect no errors.
Run: `npm run i18n:check` — expect no missing-key errors.

- [ ] **Step 5: Manual smoke check**

Run: `npm run dev`, open `/dashboard`, confirm the vocab card renders with real counts (or is hidden for a brand-new account with zero vocab activity). Stop the dev server after.

- [ ] **Step 6: Commit**

```bash
git add src/components/dashboard/VocabSnapshotCard.tsx src/app/\(app\)/dashboard/page.tsx messages/en/dashboard.json messages/ro/dashboard.json messages/es/dashboard.json messages/fr/dashboard.json
git commit -m "feat(vocab): add a vocab snapshot card to the Dashboard

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 11: Study Plan page — reuse the same vocab card

**Files:**
- Modify: `src/app/(app)/dashboard/plan/page.tsx`

**Interfaces:**
- Consumes: `VocabSnapshotCard` (Task 10), `getVocabularyAction` (Task 9).

- [ ] **Step 1: Fetch vocab data alongside the existing plan data**

In `src/app/(app)/dashboard/plan/page.tsx`, add the imports:

```ts
import { VocabSnapshotCard } from "@/components/dashboard/VocabSnapshotCard";
import { getVocabularyAction } from "@/actions/teaching";
```

Change:

```ts
  const [{ view, diag }, saved, t] = await Promise.all([
    getCommittedPlan(),
    readSavedExam(),
    getTranslations("dashboard.plan"),
  ]);
```

to:

```ts
  const [{ view, diag }, saved, t, vocab] = await Promise.all([
    getCommittedPlan(),
    readSavedExam(),
    getTranslations("dashboard.plan"),
    getVocabularyAction(),
  ]);
```

- [ ] **Step 2: Render the card in the active-plan branch only**

In the active-plan return branch (the final `return` of the function, the one with `<PlanDriftNotice drift={view.drift} />`), insert the card right after the header block and before the `<div className="mb-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">` today-tasks/progress grid:

```tsx
          <PlanDriftNotice drift={view.drift} />
        </div>
        <Link href="/dashboard/mistakes">
          <Button variant="outline" size="sm">
            {t("todaysFocus")}
          </Button>
        </Link>
      </div>

      {!("error" in vocab) && (vocab.horizon.wordsKnown > 0 || vocab.horizon.learning > 0 || vocab.unknown.words.length > 0) ? (
        <div className="mb-8">
          <VocabSnapshotCard horizon={vocab.horizon} stats={vocab.stats} />
        </div>
      ) : null}

      <div className="mb-8 grid gap-4 lg:grid-cols-[1.4fr_1fr]">
```

(This keeps the setup/passed-exam-date branches untouched — the vocab card only shows once there's an active committed plan, matching where the rest of the page's real content lives.)

- [ ] **Step 3: Type-check**

Run: `npx tsc --noEmit`
Expected: no errors (no new translation keys needed — `VocabSnapshotCard` already resolves its own `dashboard.vocab` namespace from Task 10).

- [ ] **Step 4: Manual smoke check**

Run: `npm run dev`, open `/dashboard/plan` with a committed plan, confirm the vocab card renders above the today/progress grid. Stop the dev server after.

- [ ] **Step 5: Commit**

```bash
git add src/app/\(app\)/dashboard/plan/page.tsx
git commit -m "feat(vocab): show the vocab snapshot card on the Study Plan page

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 12: Settings — configurable daily save limit

**Files:**
- Modify: `src/components/SettingsForm.tsx`

**Interfaces:**
- Consumes: `updateProfileAction` (existing, unchanged signature — `preferences.learn.dailySaveLimit` is now a valid field per Task 2), `DEFAULT_DAILY_SAVE_LIMIT` (Task 3).

- [ ] **Step 1: Add state + import**

```ts
import { DEFAULT_DAILY_SAVE_LIMIT } from "@/lib/teaching/feedTypes";
```

```ts
  const [dailySaveLimit, setDailySaveLimit] = useState(
    profile.preferences.learn?.dailySaveLimit ?? DEFAULT_DAILY_SAVE_LIMIT,
  );
```

- [ ] **Step 2: Include it in the save payload**

Current `save`:

```ts
  const save = () => {
    setFeedback(null);
    const input: ProfileUpdateInput = {
      displayName: displayName.trim() || null,
      uiLanguage,
      preferences: {
        language: { explanationsInNativeLanguage: explainNative },
      },
    };
    ...
```

change the `preferences` block to also send `learn.dailySaveLimit` (merging is handled server-side by `updateProfileAction`'s existing preferences-merge logic — confirm this by reading `src/actions/profile.ts` around the preferences write before this step; if it does a raw overwrite instead of a merge, the payload must include the FULL existing `learn` object, not just `dailySaveLimit`, to avoid clobbering `onboarded`/`topic`/`contentLanguage`/`savedArticles`):

```ts
    const input: ProfileUpdateInput = {
      displayName: displayName.trim() || null,
      uiLanguage,
      preferences: {
        language: { explanationsInNativeLanguage: explainNative },
        learn: { ...profile.preferences.learn, dailySaveLimit },
      },
    };
```

- [ ] **Step 3: Add the UI control**

Add a new `SectionBlock` after the existing `language.title` block, before the sticky save bar:

```tsx
      <SectionBlock title={t("vocab.title")} hint={t("vocab.hint")}>
        <div>
          <label htmlFor="dailySaveLimit" className={labelClass}>
            {t("vocab.dailyLimit")}
          </label>
          <Input
            id="dailySaveLimit"
            type="number"
            min={1}
            max={50}
            value={dailySaveLimit}
            onChange={(e) => setDailySaveLimit(Math.min(50, Math.max(1, Number(e.target.value) || 1)))}
          />
        </div>
      </SectionBlock>
```

- [ ] **Step 4: Add translation keys**

In `messages/en/settings.json`, add a new `vocab` namespace (sibling to `profile`/`language`):

```json
  "vocab": {
    "title": "Vocabulary",
    "hint": "How many new words you can add to active learning per day",
    "dailyLimit": "Daily save limit"
  }
```

Copy the same English block into `messages/ro/settings.json`, `messages/es/settings.json`, `messages/fr/settings.json`.

- [ ] **Step 5: Type-check + i18n parity**

Run: `npx tsc --noEmit` — expect no errors.
Run: `npm run i18n:check` — expect no missing-key errors.

- [ ] **Step 6: Manual smoke check**

Run: `npm run dev`, open `/settings`, change the daily limit, save, reload the page, confirm the value persisted. Then read an article and tap-save 1 more word than the configured limit twice each — confirm the `limitReached` notice from Task 7 fires at the right count. Stop the dev server after.

- [ ] **Step 7: Commit**

```bash
git add src/components/SettingsForm.tsx messages/en/settings.json messages/ro/settings.json messages/es/settings.json messages/fr/settings.json
git commit -m "feat(vocab): add a configurable daily save limit to Settings

Co-Authored-By: Claude Sonnet 5 <noreply@anthropic.com>"
```

---

### Task 13: Final verification + push

**Files:** none (verification only).

- [ ] **Step 1: Full build**

Run: `npm run build`
Expected: succeeds with no type errors (this also re-checks everything `npx tsc --noEmit` covers, plus static generation).

- [ ] **Step 2: i18n parity, whole app**

Run: `npm run i18n:check`
Expected: no missing-key errors across all 4 locales.

- [ ] **Step 3: Confirm the branch and push**

```bash
git rev-parse --abbrev-ref HEAD
```

Expected: `feat/item-bank` (per Global Constraints — never push to a different branch on your own initiative).

```bash
git push
```

- [ ] **Step 4: Open the preview and smoke-test end-to-end**

Per this repo's standing Vercel workflow (`.claude/CLAUDE.md`): poll the Vercel MCP `list_deployments`/`get_deployment` for this branch until `readyState: READY`, open the preview URL, sign in with `test@nexuswork.app` / `NexusDemo2026!`, and walk the full loop once: read an article → tap-save a word twice (confirm) → open `/learn/review` → grade it → check the Vocabulary tab's "Words you've met" section → check the Dashboard and Study Plan vocab cards → check Settings' daily limit control.
