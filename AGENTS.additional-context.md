# Additional project reference

Historical reference migrated from the former assistant setup. Current AGENTS.md and the user request govern behavior. Consult only sections relevant to the task; dated state and procedures need verification against current code.

# Nexas Work

## About

InfoEducație 2026 jury evaluation project. English learning platform with AI-powered exercises (Reading, Writing, Listening, Speaking). Prioritize: clean architecture, explainable code, reliable features, security. When explaining changes, use language reusable in a technical presentation.

## Tech stack

Next.js 15 App Router + React 19 + TypeScript + Tailwind. Supabase for auth and Postgres. Zod everywhere for runtime validation. All AI calls go through **OpenRouter**. Text content generation is unified on `google/gemini-3.5-flash-lite:nitro` (override with `OPENROUTER_GENERATION_MODEL`); grading and classification keep the separate `OPENROUTER_MODEL` default. The `src/lib/gemini/*` namespace is historical — it names the original provider seam, not a Gemini SDK — see [client.ts](src/lib/gemini/client.ts).

```bash
npm run dev        # Next.js dev server
npm run build      # Production build (also runs type-check)
npm run lint       # ESLint
npx tsc --noEmit   # Standalone type-check
npm test           # Deterministic Vitest suite
npm run test:e2e   # Chromium, Firefox, and mobile WebKit
```

Vitest covers domain and contract logic. Playwright covers responsive browser behavior, WCAG checks, keyboard navigation, touch targets, zoom, and runtime errors.

## How to work in here

1. Use the relevant project rules and affected code; do not reload unrelated history.
2. Inspect relevant files before making changes.
3. Reuse existing components and functions — check before creating.
4. Make the smallest correct change.
5. If a command fails twice, stop and explain why instead of retrying.
6. When editing many parts of one file, prefer one clean rewrite over many small edits.
7. Do not add `"use client"` without a clear reason.

### After every change, respond with

1. What changed
2. Files changed
3. Why
4. Commands run (if any)
5. What to test next

Keep it short and practical.

### After every change, push to Vercel and open it

This preview workflow applies to application behavior changes. Instruction-only and documentation-only maintenance needs relevant file checks, not an application build, commit, push, or deployment. Preserve the existing branch and production gates below.

The canonical post-change check is now the **Vercel preview deployment**, not localhost. Do this automatically, without being asked — this section is the standing authorization to commit + push after every change (it overrides the general "only commit/push when asked" default for this repo).

1. **Local sanity check first (protects build minutes).** Run `npm run build` (or at least `npx tsc --noEmit`). If it fails, fix it before pushing — never burn a Vercel build on code that doesn't compile. For a quick visual check you may also restart `npm run dev` in the background (log to `./active/dev-server.log` + `./active/dev-server.err.log`, never the project root).
2. **Commit + push the current working branch.** Stage only files belonging to the requested change, then commit and push the authorized branch using separate commands. Preserve unrelated working-tree changes.. Vercel's git integration auto-builds a **preview** deployment for that branch. (If the repo is ever not git-integrated, fall back to the Vercel MCP `deploy_to_vercel`.) End commit messages with the `Co-Authored-By: Claude` trailer.
3. **Wait for the deploy to be READY**, then open it. Get the preview URL + status via the Vercel MCP (`list_deployments` → newest, or `get_deployment`); poll until `readyState: READY`; then `start chrome <preview-url>` (Windows). Confirm the URL in the response.
4. **Always give the test login credentials alongside the preview link** so the user can sign straight in: `test@nexuswork.app` / `NexusDemo2026!`. Any time you output a preview URL, include these credentials next to it.

**Guardrails:**
- **Push the working branch only — this is a PREVIEW deploy. NEVER push straight to production** (`master` → examcraft-ai.vercel.app). Promote to production only when the user explicitly says "deploy to production" / "promote".
- **Secrets never get committed.** `.env.local` stays gitignored. New env vars must be added by the user in the Vercel dashboard (Settings → Environment Variables) — Claude cannot set them (no CLI, no env-write MCP tool).
- Each push triggers a ~1-3 min build and consumes build minutes — batch trivial edits where it makes sense instead of pushing every keystroke.

Project: `nexus-work` (`prj_zRZzAK6Xtag2qHmrBx1zkE5gx90W`), team `team_0qoJuwzkg8jKIm17o3pRuwB0`, production domain `examcraft-ai.vercel.app`.

### Auto-update + self-improvement

After every completed task, automatically: append new findings to `## Lessons learned`, `## Token-saving rules`, or `## Never do` as appropriate. Confirm at the end with `"CLAUDE.md updated — added: [what was added]"` or `"CLAUDE.md — no updates this session."` Don't ask for permission. Ask: "Did I waste steps?" "Could I have done this faster?" "Did I do something I should never repeat?" — capture answers in the right section.

## Architecture

### Exercise generation pipeline

Single entry point: `generateExerciseAction(exam, part, genre?)` in [src/actions/practice.ts](src/actions/practice.ts).

```
buildPrompt(exam, part)            src/lib/gemini/prompts.ts
  → chatJson(...)                  src/lib/gemini/client.ts  (OpenRouter chat completions)
  → normalizeGeneratedPayload(...) src/lib/exercises/generate.ts  (tolerant JSON coercion)
  → exerciseSchema.parse(...)      src/lib/exercises/types.ts     (Zod discriminated union)
  → validatePartShape(...)         src/lib/exercises/generate.ts  (extra invariants)
```

The model emits JSON matching `schemaByPart[part]` from [src/lib/gemini/schemas.ts](src/lib/gemini/schemas.ts) (Gemini's JSON-mode contract, separate from Zod). After parsing, `normalizeGeneratedPayload` reshapes loose model output (objects-as-arrays, alternate field names) into the Zod shape before validation. Generation retries once on validation failure, and falls back to a small hand-written `reading_part5` pool in [fallbacks.ts](src/lib/exercises/fallbacks.ts) — no other parts have fallbacks.

**Listening is a special case.** `listening_part1` skips the shared `generateExercise` path entirely; [src/actions/practice.ts](src/actions/practice.ts) branches to [src/lib/listening/generate.ts](src/lib/listening/generate.ts). The model produces transcripts + speaker tags. Audio is synthesized via **Azure AI Speech** (free F0 tier, en-GB neural voices) and cached in a global Supabase Storage bucket (`listening-audio`), keyed by content hash — each line is synthesized once and served from the CDN to all users. The warm call fires from [Listening.tsx](src/components/exercises/Listening.tsx) on mount via `ensureListeningAudioAction` in [src/actions/listening.ts](src/actions/listening.ts). Voices are resolved by `voiceForSpeaker` in [src/lib/listening/voices.ts](src/lib/listening/voices.ts); the cache layer lives in [src/lib/listening/audioCache.ts](src/lib/listening/audioCache.ts). The transcript remains visible alongside the player; if synthesis fails or is over the char cap, the exercise degrades to transcript-only view. Provider history: OpenAI TTS (deleted 2026-06-15) → ElevenLabs (2026-06-16) → **Azure AI Speech (2026-06-20)** for free-tier en-GB voices. The provider lives behind two seams — `synthesizeSpeech` in [src/lib/azure/tts.ts](src/lib/azure/tts.ts) (TTS) and `transcribeSpeech` in [src/lib/azure/stt.ts](src/lib/azure/stt.ts) (speaking STT) — so swaps don't touch the cache, player, or CSP. If the Chromium `blob:`/`data:` URL safety issue resurfaces, the fix is `AudioContext.decodeAudioData` — but the CDN URL approach in this implementation does not need it.

### Scoring pipeline

Two-stage for non-writing parts:

1. `scoreExercise(exercise, userAnswers)` in [validators.ts](src/lib/exercises/validators.ts) — exact-match scoring keyed by item key (`gap1`, `q1`, `extract1`).
2. `verifyAlternativeAnswers(items)` in [aiCheck.ts](src/lib/exercises/aiCheck.ts) — for parts where exact-match is too strict (open cloze, word formation, key word transformation), the AI judges each user answer against the Cambridge mark scheme. Returns `Record<key, boolean>` accepted overrides.
3. `applyAcceptedAnswers` merges the two into the final `perItem` map stored in `history.per_item`.

**Writing is fully separate.** Submitted via `submitWritingAction` in [src/actions/writing.ts](src/actions/writing.ts), graded by `gradeWriting()` in [aiWritingFeedback.ts](src/lib/exercises/aiWritingFeedback.ts) against four Cambridge bands. Writing attempts live in the same `history` table but render through `/dashboard/writing/[id]` instead of `/dashboard/history/[id]`.

### Mistake hub

The `history.mistake_log` JSONB column stores per-item mistake entries (`itemKey`, `firstAnswer`, `lastAnswer`, `correctAnswer`, `timesMissed`, `resolvedAt`, `similarPractice`). Updated by `updateMistakeLog()` on every submit/retry in [mistakeLog.ts](src/lib/exercises/mistakeLog.ts). The drill flow ([MistakePracticeSession.tsx](src/components/MistakePracticeSession.tsx)) loads `MistakeRow[]` produced by [src/actions/history.ts](src/actions/history.ts), which calls `describeExerciseItem()` from [itemDetails.ts](src/lib/exercises/itemDetails.ts) to extract the renderable prompt/choices/correctAnswer for any item key.

### Renderer dispatch

[ExerciseRenderer.tsx](src/components/ExerciseRenderer.tsx) is a single `switch` on `exercise.type` → one component per type. Each component implements the shared `ExerciseProps` contract in [shared.ts](src/components/exercises/shared.ts), supporting both `mode: "active"` (submit) and `mode: "review"` (with `results` + optional `onRetry`).

### Server actions, not API routes

No `app/api/` routes for generation/submission. All mutations are server actions exported from [src/actions/](src/actions/) and called directly from server components or client transitions. The Supabase server client comes from [src/lib/supabase/server.ts](src/lib/supabase/server.ts); admin-only operations require `SUPABASE_SERVICE_ROLE_KEY`. Auth gating is enforced by [middleware.ts](src/middleware.ts) — anything outside `/`, `/login`, `/signup`, `/auth/*`, `/reset-password` redirects to `/login`. Every server action also re-checks `supabase.auth.getUser()` and consumes AI quota via `consumeAiQuota()` in [src/lib/security/rateLimit.ts](src/lib/security/rateLimit.ts).

### Supabase

Migrations are sequential `supabase/migrations/0001_*.sql` … `0012_*.sql`; apply them in order against any new project. The single `public.history` table is source of truth for every attempt — exercise definition stored inline as a JSONB column (`exercise`) and read back via `exerciseSchema.parse(row.exercise)`. Writing-specific columns (`writing_feedback`, `genre`), mistake tracking (`mistake_log`, `ai_accepted`, `per_item`, `dismissed_mistakes`), and the listening part value were added in later migrations. RLS restricts everything to `auth.uid() = user_id`.

### Adding a new exercise type

The exercise type is a discriminated union — adding one touches a known set of files. Use the listening implementation as the reference example:

1. **Zod**: add a literal to `partSchema` and a new `*Zod` schema in [types.ts](src/lib/exercises/types.ts), then include it in the `exerciseSchema` discriminated union.
2. **JSON contract**: add a matching entry to `schemaByPart` in [schemas.ts](src/lib/gemini/schemas.ts).
3. **Prompt**: add a branch to `partInstructions` in [prompts.ts](src/lib/gemini/prompts.ts) and a row to `exerciseTypeByPart`.
4. **Generator normalization**: add a branch to `normalizeGeneratedPayload` in [generate.ts](src/lib/exercises/generate.ts), and to `exerciseTypeByPart` there too.
5. **Action mapping**: add a row to `partMap` in [src/actions/practice.ts](src/actions/practice.ts).
6. **Scoring**: add a case to `scoreExercise` in [validators.ts](src/lib/exercises/validators.ts). For fuzzy parts, also extend `collectVerifyItems` in [aiCheck.ts](src/lib/exercises/aiCheck.ts).
7. **Item shape for mistakes**: add cases to `itemKeysForExercise` and `describeExerciseItem` in [itemDetails.ts](src/lib/exercises/itemDetails.ts), and update `PART_NAMES` and `PART_RANGE`.
8. **Display**: add to `PART_QUESTION_RANGE` + `PART_INSTRUCTIONS` in [questionNumbers.ts](src/lib/exercises/questionNumbers.ts), and `formatPartLabel` in itemDetails for any non-`partN` slug.
9. **Component**: create `src/components/exercises/Foo.tsx` implementing `ExerciseProps`, then register it in [ExerciseRenderer.tsx](src/components/ExerciseRenderer.tsx).
10. **Selector**: add a row to `PART_OPTIONS` in [PracticeSelectorForm.tsx](src/components/PracticeSelectorForm.tsx).
11. **Migration**: add a new `supabase/migrations/00NN_*.sql` that updates the `history_part_check` check constraint to include the new part value.

## Conventions

- **Gap placeholders must be square-bracketed `[gap1]` … `[gap8]`**, never parens/braces/underscores. Enforced via prompt copy and `containsGapToken` in [generate.ts](src/lib/exercises/generate.ts); Reading Part 5 and Part 7 must NOT contain gap tokens at all (a `validatePartShape` rule).
- **The same key must round-trip** between `scoreExercise`, `describeExerciseItem`, and the rendering component. Examples: `gap1`–`gap8`, `q1`–`q6`, `item1`–`item6`, `prompt1`–`prompt10`, `extract1`–`extract8`. The mistake log and AI accepted overrides are keyed by these strings.
- **Writing never goes through the generic submit path.** `submitAttemptAction` explicitly rejects writing types; `PracticeSession` and `submitMistakePracticeAction` branch on `isWritingPart` / exercise type and use the writing-specific action and grading.
- **Listening/Speaking audio uses Azure AI Speech + Supabase Storage cache (migrated to Azure 2026-06-20; ElevenLabs originally 2026-06-16).** Each block is synthesized once via Azure (free F0 tier, en-GB neural voices) and stored in the public `listening-audio` Storage bucket, keyed by `sha256(model|voiceId|normalizedText)` (model is now the constant `azure-neural`; voiceId is an Azure ShortName like `en-GB-SoniaNeural`). The CDN URL is served to all users — no `blob:` or `data:` URLs needed. Audio degrades gracefully to transcript-only on any failure. No audio column is on `history`. Listening uses full-roster random voice variation (all en-GB voices); the Part 4 interview uses a curated best pair (`variation: "best"` in [voices.ts](src/lib/listening/voices.ts)). Required env vars: `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` (optional: `AZURE_SPEECH_TTS_FORMAT`, `AZURE_STT_LANG`, `AZURE_SPEECH_CONCURRENCY`, `SPEECH_TTS_MAX_CHARS`, `AZURE_VOICE_MALE/FEMALE/NARRATOR`, `AZURE_VOICE_BEST_MALE/FEMALE`).
- **OpenRouter, not Gemini SDK.** Despite the `gemini` namespace, `chatJson` calls `https://openrouter.ai/api/v1/chat/completions` with `OPENROUTER_API_KEY`. Text generation uses the central `OPENROUTER_GENERATION_MODEL`; evaluation uses `OPENROUTER_MODEL`, with dedicated judge and capability models where required.

## Historical lessons

Search [AGENTS.additional-history.md](AGENTS.additional-history.md) for the affected feature, error, or subsystem when past findings are relevant. Do not read the entire history by default. It preserves dated evidence; check current code before treating old state or commands as current. Append only new reusable lessons there, not session transcripts. Standing safeguards remain below.

## Never do

- **Never run review/parallel subagents (workflows, code reviews, verify panels, doc reviews) on Fable or Opus — always set `model: "sonnet"` explicitly on every agent/workflow call, unless the user explicitly asks for a bigger model (user rule, 2026-07-02).** Subagents inherit the session model by default, so a Fable/Opus session silently burns the scarce model across the whole fan-out — a 9-agent review ran entirely on Fable this way. The orchestrator stays on the session model; the fan-out is Sonnet.
- Invent Supabase columns — check schema and migrations first.
- Add `"use client"` without a reason.
- Put database writes inside client components.
- Skip Zod validation in server actions.
- Rewrite unrelated files.
- Create duplicate components before checking existing ones.
- Expose `OPENROUTER_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, or `AZURE_SPEECH_KEY` client-side.
- Add fallbacks for parts that don't have them — only `reading_part5` has a fallback pool.
- Add an audio column to `history` for listening — audio lives in the `listening-audio` Storage bucket, keyed by content hash, not on the history row.
- Fall back to the browser Web Speech API for listening audio — always degrade to the transcript text instead.
- Send writing through `submitAttemptAction` — always use the writing-specific path.
- **Always push to `codex/polish` — never create or switch to a different branch on your own initiative (Alex, updated 2026-07-15).** It's the standing active branch for this work; the "push the working branch" rule in the Vercel section means THIS branch unless Alex explicitly says otherwise.
- **Placement rollout gate (2026-07-15): migrations 0053 + 0054 are live and keep the old production placement flow compatible. After the server-owned placement actions from `codex/polish` reach production, immediately apply 0055 and verify `placement_sessions` has zero RLS policies. Never apply 0055 before the code deploy, and never leave 0054 active after cutover.**
- Never chain `git add <files>; git commit ... <<'EOF'` in PowerShell — a here-doc (`<<`) is a PARSE error in PowerShell, and a parse error aborts the ENTIRE compound line, so the `git add` BEFORE it never runs and nothing gets staged (it silently looks staged but isn't). Run `git add` as its OWN command, then `git commit -F <file>` with the message written via the Write tool (recurring "PowerShell + quotes/angle-brackets in commit messages" trap — a body containing `<SpeedInsights />` broke it again). Verify with `git status --short` that the files show `M ` (staged) before committing.
- Never run a `cd`/`Set-Location` into a `node_modules` SUBFOLDER (e.g. to `ls` the Phosphor icon dir at `node_modules/@phosphor-icons/react/dist/ssr`) in the persistent PowerShell tool — the cwd STICKS across calls, so a later `npm run build` runs from there, finds that package's `package.json`, and executes ITS build script (`@phosphor-icons/react ... vite build` → `'vite' is not recognized`) instead of the project's. The Bash and PowerShell tools share/drift this cwd. Fix: reset with `Set-Location "c:\Users\cycla\Documents\Bussines\projects\nexus-work"` before build/git, or only ever `cd` inside a subshell `(cd <dir> && <cmd>)` so the parent cwd is untouched. (Cost one failed build invocation 2026-06-26.)
- **Never run `npm run build` while `npm run dev` is serving — both write the same `.next` directory and the build corrupts the running dev server's module graph (2026-07-05).** Signature: `Runtime TypeError: __webpack_modules__[moduleId] is not a function` on whatever page loads next (it hit /login; the page's code was innocent) — same corrupted-`.next` family as the documented ENOENT/vendor-chunks + MISSING_MESSAGE trap. Fix: kill the PID on the port, `rm -rf .next` (retry once after ~3s — Windows releases the dead process's file handles late, first attempt can fail "Directory not empty"), restart dev. To verify a prod build while a dev server is up: STOP the dev server first, build, then restart dev — or accept `npx tsc --noEmit` + lint as the verification and defer the build.
- **Full exemplar coverage as of 2026-06-18: 65 exemplars, every cell Y (no fallbacks).** 13 FCE (real Cambridge), 13 KET (A2-difficulty synthetic in FCE format), 13 PET (B1-difficulty synthetic), 9 CAE reading/writing (real C1) + 4 CAE listening (C1-difficulty synthetic in FCE format), 9 CPE reading/writing (real C2) + 4 CPE listening (C2-difficulty synthetic). Lookup key: `f"{exam.lower()}_{part}"` for all cells; the bare `part` FCE fallback is no longer relied on. KET/PET and CAE/CPE listening exemplars are synthetic but use FCE structural format at the correct CEFR difficulty level — they cannot use real exam items because real KET/PET/CAE-listening have different task structures. Adding a new exemplar = add the exact `f"{exam}_{part}"` key to `gold_exemplars.py`.

- **Placement bank single-answer rule — "can X also fit?" is the authoring gate (2026-06-29).** When writing MCQ gap-fills, the most common single-answer violation is collocations where two options are both grammatically and semantically valid (e.g. "aimed/intended/designed to reduce costs" — all three work). Fix: use fixed lexical collocations ("came into force", not "came in/onto/to force"), negation+context that excludes runners-up, or vocabulary in-context where only ONE word carries the specific meaning the sentence requires. Also: a bare past participle after "despite" is ungrammatical ("despite ratified" → must be "despite being ratified"), so such a gap is a grammar trap, not a single-answer vocabulary item. Validate with `node scripts/check-bank.mjs` (structural) then MANUALLY re-read each distractor and try to justify it — tsc/the validator cannot catch semantic ambiguity.
- **Gen-ratchet iteration 1 + the Instant Item Bank plan (2026-07-08).** Commits 01ccadb/1519107 (fixes), bb553db (loops/gen-ratchet/STATE.md), cefc842 (docs/instant-item-bank.md + plan 2026-07-08-001). Durable findings: (1) **When a validator rejects a CORRECT part4 transformation for word count, the gap BOUNDARY is ours to draw — move whole words between fragments and answer until the count is in band (completed sentence byte-identical); this killed the entire part4 word-count failure class.** (2) **Diagnose an AI key-check by printing each item NEXT TO its verdict (probe-part4-keycheck.mts): the part4 checker was rejecting textbook-quality items with NO repair path — fix = applyKeyCorrection adopts the checker-named phrase + boundary-redraw, and the checker prompt states what "wrong" means for a transformation.** (3) **Sonnet-judge scale artifact: any paper with a single nitpick scores 82-84, so an avg≥85 gate is unreachable one-shot (run3: 63.4% pass, median 86) — reachable only via best-of-k selection offline; don't lower the bar, select.** (4) Delta-run recipe: copy previous run's passing cell JSONs into the new RATCHET_OUT dir, delete only retry cells — file-existence resume regens just those; rejudge.mts rescores saved gens in place (a judge change costs judge tokens only, zero regen). (5) tsx needs explicit `.mts` extensions on relative imports; a bare `cd` in one Bash call sticks and silently breaks LATER background launches (subshell `(cd … && …)` only).
- **Instant Item Bank Phase A+B SHIPPED on feat/item-bank + E2E-verified on the preview (2026-07-08, commit abee80e).** Bank live: 140 judge-passing papers (139 strict-seeded ≥83.5-bar cells from ratchet-run3 + 1 refill-admitted), migrations 0041 (daily AI quota RPC) + 0042 (pool_refill_locks) applied + probe-verified live. E2E proof chain on the SSO-gated preview: `get_access_to_vercel_url` share link → headless-CDP login (native-setter + requestSubmit) → practice starts in **2.3s / 1.7s wall-clock** serving DISTINCT papers (pool_serves rows confirm), refill fired post-response (its key-check visible in runtime logs), FCE/part5 grew 3→4 rows, locks released (0 live). **Durable orchestration lessons: (1) user-side Esc/stop KILLS background agents silently — two died mid-session; detect via SendMessage (a stopped agent REJECTS messages, a live one queues), and when it recurs, build the remaining unit INLINE synchronously instead of dispatching a third agent. (2) The sonnet reviewer loop earned it: caught `Number("")===0` silently zeroing POOL_ADMISSION_BAR (blank-env trap — guard EVERY numeric env with trim+range, not just Number.isFinite). (3) fillCell lock recipe: single atomic `insert ... on conflict do update ... where expires_at < excluded.locked_at` RPC returning `found` = one-statement acquire-or-takeover-expired; probe first=true/held=false/expired=true. (4) Listening/speaking fills stay on the raw path — the rubric judge is calibrated for text parts only. (5) `remainingUnseen` from the serve = the per-user watermark; boost grows a cell past global depth so heavy users never fall to live gen.**
- **Deep-seed pass: Sonnet 5 judge migration + the cheap-fill levers (2026-07-08).** Bank 142→208 rows / 97 of 112 text cells for ~$4 (sweep + depth-1 fill + re-anchor probes). Durables: (1) **Claude 5 family on OpenRouter THINKS BY DEFAULT — any JSON-mode call with a small max_tokens must send `reasoning: { enabled: false }` or content returns null** (the tell: finish_reason=length, completion_tokens == max_tokens, content null; the reasoning burned the whole budget invisibly). Wired permanently into ratchet-judge.mts. (2) **A judge-model swap is a RE-ANCHOR, not a slug swap**: Sonnet 5 scored the same 11 papers median −5.5 below sonnet-4.6 and flags more violations (probe-judge-s5.mts) → seed bar 78 ≡ old 83.5. Runtime admission still 4.6@83.5 (routing change = ask first). (3) **A binary "zero violations" admission rule must be part-class-aware** (admission-gate.mts): "alsoValid" flags are real defects only on CHOICE parts; on open-answer parts (part2/3/4) alternate answers are mark-scheme normal AND aiCheck accepts them at scoring — the blanket rule was discarding part2 papers scoring 78-82 over one flag. (4) **The cheapest bank rows are a judge-sweep of already-saved gens** (ratchet runs save 3 gens/cell but judge only the first): judge-sweep.mts admitted +20 rows at ~$0.02/row, ~7x cheaper than gen-and-judge. (5) The 15 cells still empty at bar 78 are exactly the known-weak prompt families (Cambridge part1/part3/part4, dele_reading_cloze, IELTS_GT completion) — never brute-force them with retries (~$0.01/failed try); they are ratchet iteration 2's prompt-fix target list, recorded in loops/gen-ratchet/STATE.md.
- **Critique-revise gap-fill result: repair converts single-violation near-misses only (2026-07-08).** active/gap-fill.mts (judge-notes-driven minimal Haiku edit + re-judge, hard $-ledger brake) filled 4 of the 15 empty cells for ~$1.22 real. The conversion rule it proved: **a repair edit is worth buying only when viol<=1 AND avg>=75 — multi-violation part1-family papers are whack-a-mole (repair shaves 1-2 flags, the re-judge finds another; one repair even scored LOWER 78/72->55/68). The 11 cells still empty (CAE/CPE/FCE part1, FCE/CPE part4, KET/PET part1+part3, DELE_B1/C2 cloze) are pure generation-prompt craft — no amount of edit/retry money fills them; they are ratchet iteration 2's list.** Also: my per-action cost ledger overestimated ~25% vs real OpenRouter spend (est $1.52, real $1.22) — safe direction.
- **Prompt-rule fix round on the 10 hardest cells: violations dropped (6->2 per part1 roll) but NOT to zero — the residual is a MODEL-CAPABILITY ceiling, not a prompt gap (2026-07-08, commit 176f8ad).** Hardened partInstructions (part1/dele_cloze anchor-lock + named near-synonym ban, part3 derived-form-within-level, part4 no-padding/no-invention/structural-only) from the judge's actual violation notes. The re-run filled only DELE_B1 (saved+repair); fresh part1 gens still land 2-6 violations. **This matches the bake-off ranking exactly (haiku 75.4 / sonnet 88.6 / opus 98.4 authenticity): once mechanical rules are in the prompt and violations still repeat, stop iterating prompts — the generator model is the binding constraint.** Remaining lever for the 10 cells = one-off OFFLINE seed with Sonnet as generator (env OPENROUTER_MODEL in the seed process only, production routing untouched, ~$1-1.5) — needs Alex's ok + an OpenRouter top-up (balance $0.67, shared with runtime refills).
- **Bank reached FULL 112/112 coverage via SUBSCRIPTION-authored papers for the 10 model-ceiling cells (2026-07-08).** The recipe: dump the REAL buildPrompt contracts to files ($0, active/dump-prompts10.mts), ONE Sonnet subagent authors all papers in a single context (~310K tokens + ~240K for one SendMessage fix round), the orchestrator admits via the REAL pipeline gates (normalizeGeneratedPayload -> exerciseSchema -> validatePartShape) + the Sonnet 5 judge (active/sub-admit.mts) — judging cost ~$0.10 OpenRouter total. First pass 6/10 admitted (three at 86.5), fix round +2 at 89, orchestrator distractor-surgery +1 at 89. Durables: (1) **Sonnet-class authoring clears the bar where Haiku cannot — confirms the bake-off ceiling empirically (6/10 first-pass vs Haiku's ~0/40 on the same cells).** (2) **The airtight MC distractor pattern: wrong options must be GRAMMATICALLY INCAPABLE of the frame (verbs that cannot take 'to' at all: notice/examine/affect), not merely semantically absurd — semantically-absurd-but-grammatical options (listen/answer/reply + 'to') keep getting flagged as 'plausible collocation'.** (3) **Judge-variance stop rule: when successive verdicts on near-identical content oscillate (76.5 -> 76.5 -> 58.5) and the notes contradict earlier notes, STOP editing — you are chasing noise. Resolve with majority-of-3 independent verdicts (admit on 2/3 full-gate passes), the adversarial-verify pattern; KET/part1 admitted 82/85+82/85 over one noisy 62/55.** (4) The agent self-catching a real living person's name in an exam item (CPE part4) is a reminder generated exam content needs a proper-noun sweep.
- **Instant Item Bank Phases C+D BUILT via 3 parallel sonnet agents on disjoint main-tree files (2026-07-08, commit 92ce48d on feat/item-bank).** U6 audio pre-bake at fill time + U7 critique-revise in admission + U8 tag-steered refill + U9 calibration flywheel (migration 0043 flagged_at/flag_reason, applied live). Durables: (1) **inspect what's ALREADY baked before planning media pre-warm work — speaking photos were baked at generation (generateExamPhotos inside the generators), so U6 shrank to listening audio only; the content-hash audio cache means "pre-bake" is just calling getOrCreateAudioUrl at fill time and the client's warm call becomes a cache hit.** (2) The disjoint-file agent contract held: 3 sonnets edited the same working tree concurrently with pinned ownership + "filter tsc output for YOUR files"; each correctly attributed the others' in-flight red to "not mine", and the last-finishing agent ran whole-tree tsc green. Sequence any cross-file wiring (fill/admission focusTags) as an orchestrator wave AFTER the agents. (3) **An orchestrator Edit failing "File has been modified since read" mid-fan-out = a concurrent agent touched it — just re-Read and re-apply; it is the expected cost of parallel main-tree agents, not a conflict.** (4) An attacker-controlled client id (poolRowId at submit) is trusted ONLY after an RLS-scoped existence check against the server-written record (pool_serves) — a returned row IS the proof; forged ids silently persist null, never an error. (5) The critique-revise trigger encodes the offline gap-fill conversion rule (avg ≥75 AND ≤1 violation, exactly ONE revision) — porting an experimentally-proven threshold beats inventing one.
