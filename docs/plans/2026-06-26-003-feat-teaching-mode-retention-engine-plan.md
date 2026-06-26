---
title: "feat: Teaching Mode as a habit-forming product (Retention Engine woven through the roadmap)"
type: feat
status: active
date: 2026-06-26
plan_depth: deep
origin: docs/teaching-mode-roadmap.md
---

# feat: Teaching Mode as a habit-forming product

## Summary

Build the **Teaching Mode** acquisition track (the resolved brief in [docs/teaching-mode-roadmap.md](../teaching-mode-roadmap.md)) — but re-sequence it so that **retention is a first-class system, not an afterthought**. The roadmap already nails the pedagogy (the input-skewed loop, output-with-recast, the Personal Language Graph). This plan overlays a **Retention Engine** on that spine and threads it through every slice, tuned to maximize daily return: aggressive-but-on-brand streaks with loss-aversion, a variable-ratio reward reveal, real progress that visibly climbs every session, re-engagement push notifications, daily-goal pressure, and a frictionless zero-willpower rep.

The load-bearing insight: **the addictiveness mechanics and the acquisition spine are the same three systems**, viewed through the Hook Model (Trigger → Action → Variable Reward → Investment):

- **Investment = the Personal Language Graph (S1).** Every session deposits saved words, chunks, a climbing words-known count, and the streak. The graph IS the switching cost and the loss-aversion engine — there is no separate "moat" to build.
- **Variable Reward = Output-with-Recast (S2).** Being understood by the AI / advancing a story is the dopamine ("communication, not points"); the post-session reveal makes the reward *variable*.
- **Trigger + Action = the loop entry.** A push notification or a streak-at-risk nudge (external trigger) plus the urge to be heard (internal trigger) drop the learner into a single-tap, voice-first rep.

So this is not "bolt gamification onto a learning app." It is "the thing that makes acquisition work (forced output + accumulating personal model) is also the thing that makes it sticky." That synthesis is the plan's spine and the answer to "make it as addictive as possible."

**Maximize-retention posture, honestly skinned.** You chose to push every solo-retention lever (aggressive streaks + loss-aversion, variable-ratio rewards, push/FOMO nudges, daily-goal pressure). This plan delivers all of them — but in the warm editorial skin the app already owns (a botanical streak, not a casino flame) and behind an honest-metrics guardrail (no fabricated numbers; eRVS shown as "calibrating" until it is real). This is not softening: with a jury audience and teen learners, deceptive/casino mechanics *reduce* retention and tank the InfoEducație score, so honest-but-aggressive is the actual global optimum. The aggression lives in the *mechanics and cadence* (loss-aversion framing, variable reward, push timing, FOMO copy), never in faking data.

Delivered in six phases mirroring the roadmap slices, front-loading the cheapest retention wins (Slice 0's logic), with the Retention Engine and push infrastructure built in Phase A so every later slice plugs into it:

- **Phase A — Seam + Retention infrastructure.** The `mode` seam, the teaching-session container, engagement state, Web Push infra, and the Retention Engine core module.
- **Phase B — The demo loop with the Hook baked in.** Conversation + recast (the variable reward) + the frictionless entry + the post-session reward reveal + first streak + first milestone. The jury WOW.
- **Phase C — The daily ritual.** Loop shell + clickable reader + listening + daily-goal/streak surface + "since you were gone" recap + push triggers wired.
- **Phase D — The investment moat.** The Personal Language Graph (loss-aversion engine + climbing words-known).
- **Phase E — The retention payoff layer.** eRVS horizon (calibrated), can-do milestones, level portrait, matured milestone moments, cold-start activation (placement + self-completing checklist), L1 layer, Theory Notebook.
- **Phase F — Depth + consequence-pull.** Error-triggered micro-lessons, scenario role-plays with story-mode production gates, chunk builder; an optional light-social layer flagged but deferred.

---

## Problem Frame

Teaching Mode does not exist in code yet (no `src/lib/teaching/`, no `mode` column — verified). The roadmap resolves *what* to build and *in what order* for acquisition. What it does **not** resolve is the engagement architecture: §3d ("Beating laziness") and §3c (the living dictionary) gesture at it, but there is no streak system, no reward scheduler, no re-engagement channel, no daily-goal mechanic, and no push notifications anywhere in the app.

The exam-prep side actually went the *opposite* direction on purpose: [src/lib/study/homeSignals.ts](../../src/lib/study/homeSignals.ts) + [src/components/dashboard/ConsistencyStrip.tsx](../../src/components/dashboard/ConsistencyStrip.tsx) are a deliberately **anti-streak** "calm weekly attendance" surface ("always honest — no streak, no flame, no guilt"), and the dashboard-delight ideation explicitly rejected XP / leagues / Duolingo flames as off-brand. That was the right call for the *exam-prep launchpad*. Teaching Mode is a different surface with a different job — a daily habit, not a periodic exam grind — so it gets the aggressive retention layer the exam side declined, **without** retrofitting it onto exam-prep (which keeps its calm philosophy intact).

The core problem this plan solves: **build the acquisition track such that the first thing a learner experiences is a hook, the daily return is engineered, and leaving feels like a loss** — while staying jury-defensible and reusing ~90% of the existing engine.

What we have to build on (reuse, do not rebuild):

- The **generator** (`generateExerciseAction(exam, part, genre?)`) — teaching content rides it via topic-as-`genre` (no new exercise type).
- The **speaking stack** — `speakingTurnAction`, VAD, `Speaking.tsx`, Azure TTS/STT/Pronunciation Assessment. The conversation+recast reward reuses this whole pipeline.
- The **`history` table + `mistake_log` JSONB** — the shared competence substrate; the `mode` column is the seam.
- The **dashboard reward primitives already built** — `ReadinessRing` (animated count-up SVG), the animated `BlobField`, the `.reveal` stagger, the count-up pattern. The progress surfaces (words-known counter, eRVS horizon, level portrait) reuse these.
- The **PWA + service worker** ([public/sw.js](../../public/sw.js)) — already registered in production; Web Push adds two handlers to it (the SW currently has none).
- **Profiles** (`preferences jsonb`, `native_language`, `cefr_level`) and the **`sessions`/mock infra**, the i18n system (`next-intl`, per-namespace catalogs + `scripts/check-i18n-parity.mjs`), and the migration chain (latest = `0031`, so teaching starts at `0032`).

What is genuinely net-new: the `mode` seam, the teaching-session container, engagement state, the Retention Engine module, **Web Push** (no push anywhere today), and the acquisition systems the roadmap describes (graph, reader, eRVS).

---

## High-Level Technical Design

### The Hook Model over the acquisition spine

The retention loop and the pedagogy loop are one loop. Each Hook phase is realized by an existing spine system, so "addictive" and "teaches well" are the same code.

```mermaid
flowchart TB
  subgraph Trigger
    P[Push notification / streak-at-risk / reviews-due]
    I[Internal: urge to be heard, boredom, daily ritual]
  end
  P --> ENTER
  I --> ENTER
  ENTER[One-tap entry: resume last lesson or cheapest output turn] --> ACT

  subgraph Action
    ACT[Voice-first laddered rep: recognize -> gap -> free]
  end
  ACT --> REWARD

  subgraph VariableReward[Variable Reward = S2 Output-with-Recast]
    REWARD[AI/character responds meaningfully + recast diff]
    REVEAL[Post-session reveal: words learned, surprise praise, rare bonus]
  end
  REWARD --> REVEAL
  REVEAL --> INVEST

  subgraph Investment[Investment = S1 Personal Language Graph]
    INVEST[Deposit: saved words/chunks, words-known climbs, streak +1, SRS scheduled]
  end
  INVEST -->|raises switching cost + schedules tomorrow's due items| Trigger
  INVEST -->|errors| MLOG[mistake_log -> free transfer to exam-prep]
```

The strategic property: the **Investment phase feeds the next Trigger** (due reviews schedule tomorrow's push; the growing graph is what would be lost). That closed loop is what makes a product habit-forming — and here it is literally the SRS + coverage machinery the roadmap already requires.

### Re-engagement (push) pipeline

Net-new. The only third-party-free way to pull a lapsed learner back. iOS delivers Web Push **only to an installed PWA** (16.4+) — the PWA work already shipped, so this is reachable.

```mermaid
flowchart LR
  subgraph Client
    A[Opt-in prompt after first win] --> B[PushManager.subscribe with VAPID public key]
    B --> C[Save subscription -> server]
    SW[Service worker: push + notificationclick handlers]
  end
  C --> DB[(push_subscriptions table)]
  subgraph Server
    CRON[Vercel Cron hourly] --> ROUTE[/api/push/dispatch: pure trigger logic/]
    ROUTE -->|streak-at-risk this evening, reviews due, win-back after lapse| SEND[web-push send to due subscriptions]
  end
  DB --> ROUTE
  SEND --> SW
  SW -->|notificationclick| ENTER[Deep-link into /learn one-tap entry]
```

### Streak state machine (aggressive + merciful)

Loss-aversion is the lever; the freeze is what keeps loss-aversion from becoming attrition. Mercy is a retention feature, not a softening — a streak that punishes one missed day churns the user it was meant to keep.

```mermaid
stateDiagram-v2
  [*] --> None
  None --> Active: first qualifying session
  Active --> Active: session on a new day (count+1, evening push armed)
  Active --> AtRisk: day rolls over with no session yet (evening "save your streak" push)
  AtRisk --> Active: session before midnight (saved + relief reward)
  AtRisk --> Frozen: missed, but a freeze token is available (auto-spent, gentle notice)
  Frozen --> Active: next session (streak intact, token consumed)
  AtRisk --> Broken: missed with no freeze token
  Broken --> Active: next session (streak resets to 1, "comeback" framing, no guilt copy)
```

---

## The Retention Engine (the addictiveness model)

This is the heart of the plan — the named levers, each mapped to the unit that builds it and the slice it rides. All live in `src/lib/teaching/retention/` and the `/learn` surface only; none touch exam-prep.

- **L1 — Aggressive streak + loss-aversion (botanical skin).** A real consecutive-day streak (separate from exam-prep's anti-streak attendance strip). Loss-aversion is the engine: an evening "your N-day streak is at risk" state and push. Skinned as the growing seed→sprout→leaf botanical motif in `#5D7052`, never a flame. Freeze tokens (earned by hitting weekly goals) auto-spend to prevent one-miss churn. **Built in U4 (logic) + U6/U8 (surface). Rides Slice 0/1/2.**
- **L2 — Daily-goal pressure + perfect-week.** A learner-set daily goal (a tiny default, e.g., "1 conversation") with a visible ring that fills, and a 7-day "perfect week" tracker that grants a freeze token. Adjustable so it never feels impossible (zero-willpower rule). **U4 + U8.**
- **L3 — Variable-ratio reward reveal.** The post-session screen reveals *real* gains (words learned today, words-known delta, streak) but wraps them in a **variable** envelope: unpredictable praise lines, an occasional rare "double-words day" or surprise badge-moment, escalating celebration at thresholds. Variable-ratio reinforcement is the strongest schedule; the data is honest, only the framing/bonus is variable. **U4 (scheduler) + U6 (first reveal).**
- **L4 — Progress that climbs every session.** The hero numbers that visibly go up: **words-known counter**, the **eRVS Vocabulary Horizon** (calibrated, Slice 4), the **Level Portrait** (A2→B1→B2 fill). Reuses the `ReadinessRing` / count-up primitives. The graph makes "I am getting better" a felt, climbing fact each day. **U6 (stub: session/words count) → U9 (real words-known) → U10 (eRVS + portrait).**
- **L5 — Re-engagement push.** External triggers: streak-at-risk (evening), reviews-due ("3 words are ready to stick"), win-back after a lapse, "your conversation partner is waiting." Smart cadence, honest content, opt-in, deep-links to the one-tap entry. **U3 (infra) + U8 (triggers).**
- **L6 — FOMO / since-you-were-gone recap.** On return, a "what changed while you were gone" strip — reviews that came due, streak status, a teaser of the next topic/episode. Manufactures a daily reason to open. **U8.**
- **L7 — Milestone celebration moments.** One-time CSS bloom + line at real milestones (first conversation, first 100/1000 words known, level-up, 7/30-day streak), fired once and remembered. Reuses the dashboard milestone pattern. **U6 (first-session moment) → U10 (matured set).**
- **L8 — Frictionless zero-willpower entry.** The loop never blank-pages: one tap resumes the last lesson or starts the smallest output turn; production is voice-first and laddered (recognize → fill-the-gap → free) per SRS state. The cheapest rep that still counts is always the default. **U6 (entry) + carried through the loop.**
- **L9 — (Deferred, optional) light social proof / challenges.** Friend streak-keeping or weekly challenges — the one extrinsic lever you previously declined (leagues/leaderboards). Held out of scope; flagged in U12 as an explicit add-later decision, not built.

**Guardrail layer (jury-defensible, and itself retention-positive):** honest metrics only (no fabricated numbers; eRVS hidden/"calibrating" until real per the roadmap's #1 risk); streak freeze + comeback framing (no guilt copy, no red verdicts — consistent with the exam side's "no red by design"); push is opt-in, capped per day, and every notification is true; a one-tap "quiet mode" / reminder-time setting. These make the aggressive levers survive the InfoEducație panel and reduce the attrition that pure punishment causes.

---

## Key Technical Decisions

- KTD1. **The Hook Model maps onto the existing spine — no separate engagement product.** Investment = the Language Graph (S1), Variable Reward = Output-with-Recast (S2), Trigger/Action = the loop entry. The Retention Engine is orchestration + surfaces over systems the roadmap already requires, not a parallel build. This is why "maximally addictive" costs far less than it sounds.
- KTD2. **Maximize via aggressive mechanics in an on-brand skin behind an honest-metrics guardrail.** The aggression is in cadence and framing (loss-aversion, variable reward, push timing, FOMO), never in faking data. Botanical streak, honest numbers, freeze mercy. Rationale: deceptive mechanics lose this audience and the jury; honest-but-aggressive is the global optimum and the only version that ships.
- KTD3. **Teaching's aggressive streak is SEPARATE from exam-prep's anti-streak attendance strip.** Do not retrofit a flame/loss-aversion onto `ConsistencyStrip`/`homeSignals` (a deliberate calm surface). The streak system lives only in `src/lib/teaching/` and renders only on `/learn`. The two surfaces keep their distinct philosophies; the `mode` seam enforces it.
- KTD4. **Engagement state in dedicated teaching tables, isolated.** A `teaching_sessions` table (the session container / `lessons`) and a `teaching_engagement` row per user (streak count, longest, last-active-day, freeze tokens, daily goal, notification prefs) — both RLS by user, both in `src/lib/teaching/`. Reuse `profiles.preferences` only for cross-cutting prefs (reminder time, quiet mode). The teaching layer imports the shared engine; the engine never imports teaching (the roadmap's one-way isolation rule).
- KTD5. **Web Push via the existing hand-rolled SW + VAPID + `web-push`, sent from a Vercel Cron route.** Add `push` + `notificationclick` handlers to [public/sw.js](../../public/sw.js); store subscriptions in `push_subscriptions`; generate VAPID keys (user sets `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` + a `NEXT_PUBLIC_VAPID_PUBLIC_KEY` in Vercel — Claude cannot set env vars); a Vercel Cron hits `/api/push/dispatch` hourly which runs **pure trigger logic** over engagement state and sends due notifications. The small `web-push` npm dep is justified (raw VAPID JWT + payload encryption is error-prone); it is server-only. No third-party push SaaS.
- KTD6. **Variable-ratio reward = real data, variable envelope.** The scheduler decides *which* celebration/praise/bonus to show from a weighted set with a rare high-reward tail; the underlying numbers (words learned, streak, words-known) are always true. Keeps it addictive and honest at once.
- KTD7. **All engagement logic is pure + node-probe checkable.** Streak transitions, daily-goal completion, reward selection (seeded), and push-trigger eligibility are pure functions in testable modules (the `homeSignals.ts` pattern: "kept pure so the gating logic is node-probe checkable"). **There is no test runner in this repo** — "test scenarios" below are node-probe assertions over these pure functions, plus `tsc`/`build`/`i18n:check` and manual preview checks, never `.test.ts` files.
- KTD8. **Teaching content reuses the generator via topic-as-`genre`** (the roadmap's key reuse insight) — no new exercise type, none of the 11-file add-a-type change. The conversation+recast reuses the speaking stack unchanged.
- KTD9. **All new user-facing copy is localized** in a new `learn` (or `teaching`) i18n namespace across en/ro/es/fr, registered in `src/i18n/config.ts` NAMESPACES and parity-checked. Push notification bodies are localized too (read the subscriber's `ui_language`). Honest, non-guilt copy is a guardrail requirement, not just translation.

---

## Requirements

**Habit loop & friction**
- R1. A learner can enter a teaching session in a single tap that either resumes the last lesson or starts the cheapest output turn — never a blank page.
- R2. Production reps are voice-first and laddered by SRS state (recognize → fill-the-gap → free); the smallest rep that advances a word is always offered.
- R3. The loop gracefully collapses to a single output turn + recast on a short day, and chains (topic → topic) for motivated learners.

**Streak & loss-aversion (L1/L2)**
- R4. The system tracks a real consecutive-day teaching streak (current + longest), separate from exam-prep's attendance strip, advancing once per UTC day with a qualifying session.
- R5. When a day rolls over with no session, the streak enters an at-risk state that drives an evening "save your streak" surface and push; a freeze token auto-spends to prevent a one-miss break.
- R6. A learner sets a daily goal (small default) shown as a filling ring; completing 7 days grants a freeze token ("perfect week").

**Variable reward (L3/L7)**
- R7. Every session ends in a reward reveal showing real gains (words learned, words-known delta, streak) wrapped in a variable envelope (praise/bonus selected from a weighted set with a rare high-reward tail).
- R8. Real milestones (first conversation, words-known thresholds, level-up, streak milestones) fire a one-time celebration moment, remembered so it never repeats.

**Progress made visible (L4)**
- R9. A words-known counter visibly climbs after sessions that harvest new words (stub: session/words count until the graph exists).
- R10. A Level Portrait shows A2→B1→B2 progress; the eRVS Vocabulary Horizon appears only after calibration data exists, shown as "calibrating" until then.
- R11. On return, a "since you were gone" recap shows reviews that came due, streak status, and a next-content teaser (L6/FOMO).

**Re-engagement / push (L5)**
- R12. A learner can opt into push notifications after their first win; the subscription is stored server-side and is revocable.
- R13. An hourly server job sends honest, deep-linking notifications on real triggers: streak-at-risk (evening), reviews-due, win-back after a lapse — capped per day and respecting a reminder-time / quiet-mode setting.
- R14. Tapping a notification deep-links straight into the one-tap session entry.

**Activation / cold-start**
- R15. A brand-new learner is onboarded via a placement (interest + level) that seeds a first lesson on a chosen topic immediately (first-lesson-on-interest).
- R16. A self-completing "get started" checklist orients new learners and dismisses itself when activated.

**Guardrails (honesty) & separation**
- R17. No engagement surface ever shows a fabricated number; eRVS is hidden or labeled "calibrating" until real; streak break uses comeback framing with no guilt copy and no red verdict.
- R18. Push is opt-in, true, capped, and quiet-hours-aware; a learner can disable all nudges in one tap.
- R19. `src/lib/teaching/` imports the shared engine but the engine (`src/lib/exercises/`) never imports teaching; the only data bridge is the shared `mistake_log` written through the existing column.
- R20. Exam-prep analytics filter `mode='exam'`; teaching reads `mode='teaching'`; neither surface's metrics pollute the other.

---

## Output Structure

New surfaces and modules created by this plan (existing engine files are modified in place, not shown):

```
src/
  app/
    (app)/learn/                      teaching route group (mode='teaching')
      page.tsx                        the daily-loop home / one-tap entry
      session/[id]/page.tsx           a running lesson (loop blocks)
      reader/page.tsx                 clickable reader (Slice 2)
      notebook/page.tsx               Theory Notebook (Slice 4)
    api/push/
      dispatch/route.ts               Vercel Cron target: pure trigger logic -> web-push
  actions/
    teaching.ts                       session lifecycle, content wrapper bridge
    teachingEngagement.ts             record session, streak/goal/reward, recap
    push.ts                           subscribe / unsubscribe / send helpers
  lib/teaching/
    retention/
      streak.ts                       pure streak state machine
      dailyGoal.ts                    pure goal/perfect-week logic
      reward.ts                       pure variable-ratio reward selector (seeded)
      pushTriggers.ts                 pure push-eligibility logic
      events.ts                       engagement event recorder (impure boundary)
    curriculum.ts                     static curriculum config (K2)
    generate.ts                       content wrapper: topic -> genre (K4)
    graph/                            Personal Language Graph (Slice 3; own sub-plan)
    theory/                           curated MDX theory (Slice 4; Alex-provided)
  components/learn/
    SessionEntry.tsx                  frictionless one-tap entry
    RewardReveal.tsx                  variable reward reveal
    StreakBadge.tsx                   botanical streak + at-risk state
    DailyGoalRing.tsx                 goal ring
    SinceYouWereGone.tsx              return recap (FOMO)
    MilestoneMoment.tsx               one-time celebration
    LevelPortrait.tsx                 A2->B1->B2 fill (+ eRVS horizon, Slice 4)
    PushOptIn.tsx                     post-win opt-in prompt
  components/pwa/
    (extend ServiceWorkerRegister)    pass VAPID key, expose subscribe
supabase/migrations/
  0032_teaching_mode_seam.sql         mode column + teaching_sessions
  0033_teaching_engagement.sql        teaching_engagement + push_subscriptions
messages/<locale>/learn.json          new i18n namespace (en/ro/es/fr)
```

The per-unit `**Files:**` lists are authoritative; this tree is the scope shape.

---

## Implementation Units

> Phases D and E each contain a multi-week subsystem (the Language Graph; the calibrated eRVS) that the roadmap flags as the #1 risk. They are specified here at the **retention-contract level** — what they must feed the engine and how the engagement surfaces consume them — and should each get their own dedicated `/ce-plan` when reached, exactly as every prior roadmap slice did. Phases A–C and the engagement surfaces are specified implementer-ready.

### Phase A — Seam + Retention Infrastructure

### U1. Mode seam + `/learn` route shell + isolation boundary

- Goal: Establish the hard seam (`mode` column) and a chrome-free-of-exam teaching surface so every later unit has a home and exam-prep analytics stay uncontaminated.
- Requirements: R19, R20.
- Dependencies: none.
- Files: `supabase/migrations/0032_teaching_mode_seam.sql` (add `mode text not null default 'exam'` + check `in ('exam','teaching')` to `history`; create `teaching_sessions`), `src/lib/exercises/types.ts` (extend the history row read with `mode`), `src/app/(app)/learn/page.tsx` (placeholder home), `src/app/(app)/learn/layout.tsx`, `src/lib/teaching/index.ts` (barrel + an ESLint/notes boundary comment), `messages/en/learn.json` (+ ro/es/fr stubs), `src/i18n/config.ts` (register `learn` namespace), probe: `active/probe-mode-seam.mjs`.
- Approach: Additive migration applied live via Supabase MCP (verify with `list_migrations` + `pg_get_constraintdef` before relying on it — the IELTS-class "grade-then-fail-INSERT" guard). Exam dashboards already query without `mode`, so defaulting to `'exam'` is behavior-preserving; teaching writes `mode='teaching'`. The route group is inside `(app)` so middleware auth-gates it. The isolation rule (R19) is documented at the top of `src/lib/teaching/index.ts`; a grep in CI/review confirms `src/lib/exercises/` never imports `teaching`.
- Patterns to follow: the `mode`-style seam from the roadmap §4; migration discipline from the DELE/IELTS plans (apply live + verify constraint def); route-group + middleware gating from the existing `(app)` group.
- Test scenarios:
  - Probe: a `history` insert with no `mode` defaults to `'exam'`; an insert with `mode='teaching'` round-trips; an insert with `mode='other'` is rejected by the check.
  - Probe: an exam-prep diagnostics query (no `mode` filter) returns the same rows before and after the migration (no regression).
  - `tsc` green after the type extension; `i18n:check` green with the new namespace stub.
- Verification: `/learn` renders behind auth; exam dashboards unaffected; `list_migrations` shows `0032` live.

### U2. Teaching-session container + content wrapper

- Goal: A thin session/lesson lifecycle (start, resume, chain, complete) and the single bridge to the engine, so the loop has a backbone and content comes from the existing generator.
- Requirements: R1, R3, R8 (`mistake_log` write-through), R19.
- Dependencies: U1.
- Files: `src/actions/teaching.ts` (`startOrResumeSessionAction`, `completeSessionAction`, `chainSessionAction`), `src/lib/teaching/generate.ts` (topic→`genre` wrapper over `generateExerciseAction`), `src/lib/teaching/curriculum.ts` (static config: a minimal A2/B1 vocab+chunk seed), `src/lib/teaching/sessionShape.ts` (pure session/loop-step model), probe: `active/probe-session.mjs`.
- Approach: `teaching_sessions` holds `{ id, user_id, status, topic, started_at, completed_at, blocks_done }`. The content wrapper passes the teaching topic as `genre` to the existing generator (KTD8) and reuses the content-hash cache. Completing a session writes any errors to the shared `mistake_log` through the existing column (R19 — data bridge, not code import). Session state is pure where possible (`sessionShape.ts`) so resume/chain logic is node-probe checkable.
- Patterns to follow: server-action + Zod validation conventions in `src/actions/`; the `persistAttempt` extraction pattern (shared helpers in a non-`"use server"` module); `getClaims()` over network `getUser()` for the per-call auth.
- Test scenarios:
  - Probe (pure): start with no open session → new session; start with an open session → resume the same id; complete → status flips and `completed_at` set; chain → a fresh session inheriting nothing but the user.
  - Probe: the content wrapper produces a valid `Exercise` for a teaching topic (passes `exerciseSchema.parse`) — proves topic-as-`genre` works.
  - `tsc` green; no import from `src/lib/exercises/` *into* anything the engine imports back (grep).
- Verification: a session can be started, completed, and chained from the `/learn` placeholder; a completed session's error appears in `history.mistake_log` with `mode='teaching'`.

### U3. Web Push infrastructure

- Goal: The re-engagement channel — the single highest-leverage retention lever for a daily-habit product, and entirely net-new (no push anywhere today).
- Requirements: R12, R14, R18.
- Dependencies: U1.
- Files: `public/sw.js` (add `push` + `notificationclick` handlers — must not disturb the existing fetch/cache strategy), `supabase/migrations/0033_teaching_engagement.sql` (create `push_subscriptions` here alongside engagement state — see U4), `src/actions/push.ts` (`subscribeAction`, `unsubscribeAction` saving the `PushSubscription` JSON), `src/components/learn/PushOptIn.tsx`, `src/components/pwa/ServiceWorkerRegister.tsx` (expose `NEXT_PUBLIC_VAPID_PUBLIC_KEY` + a `subscribe()` helper), `package.json` (`web-push`), `src/lib/teaching/push/send.ts` (server-only send wrapper), probe: `active/probe-push-payload.mjs`.
- Approach: The SW gains `self.addEventListener('push', ...)` (show a notification from the JSON payload) and `'notificationclick'` (focus/open the deep-link URL) — additive, leaving the network-first/cache-first/bypass logic untouched. The client `subscribe()` calls `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: <VAPID public> })` and POSTs the subscription to `subscribeAction`. `web-push` (server-only) signs/encrypts sends. **VAPID keys are env vars the user must set in Vercel** (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`) — Claude cannot set env vars. iOS note: push delivers only to the installed PWA (16.4+), which the PWA work enables; opt-in copy should nudge "Add to Home Screen" on iOS.
- Patterns to follow: the hand-rolled SW philosophy (additive, deploy-safe); the env-var-set-by-user pattern from the Azure/ElevenLabs lessons; the InstallPrompt opt-in component shape.
- Test scenarios:
  - Probe (Node): build a sample notification payload and sign it with `web-push` using a throwaway VAPID pair → returns 201-shaped request (no real send needed); proves the dep + key handling works.
  - Manual (preview, real device/PWA): opt-in prompt → browser permission → a test send shows a notification → tapping it deep-links into `/learn`.
  - `tsc` + `build` green; the SW change does not alter the existing offline/cache behavior (manual: offline page still works; static assets still cache-first).
  - CSP/headers: confirm no new directive needed (push is SW-internal + same-origin subscribe POST; sends are server→push-service, not browser-governed).
- Verification: a subscription row is stored; a manual dispatch reaches an installed PWA; opt-out removes the subscription.

### U4. Retention Engine core (pure logic + event recorder)

- Goal: The brain — pure, testable streak/goal/reward/push-trigger logic plus the impure event recorder that ties a completed session to a streak update and a reward.
- Requirements: R4, R5, R6, R7, R13, R17, KTD7.
- Dependencies: U1, U2, U3.
- Files: `src/lib/teaching/retention/streak.ts` (pure state machine), `dailyGoal.ts` (pure), `reward.ts` (pure, seeded variable-ratio selector), `pushTriggers.ts` (pure eligibility), `events.ts` (impure: reads/writes `teaching_engagement`), `src/actions/teachingEngagement.ts` (`recordSessionAction` → returns the reward reveal payload), migration `0033_teaching_engagement.sql` (the `teaching_engagement` row: `streak_current`, `streak_longest`, `last_active_day`, `freeze_tokens`, `daily_goal`, `goal_progress_day`, `notif_prefs jsonb`, `seen_milestones jsonb`), probes: `active/probe-streak.mjs`, `active/probe-reward.mjs`, `active/probe-push-triggers.mjs`.
- Approach: `streak.ts` implements the state machine in the HTD (None/Active/AtRisk/Frozen/Broken) as a pure `(state, now) → state`. `dailyGoal.ts` computes goal completion + perfect-week + freeze-token grant. `reward.ts` selects a celebration/praise/bonus from a weighted table given a seed (the real gains are passed in and never invented — KTD6/R17). `pushTriggers.ts` returns which (if any) honest notification a user is due, given engagement state + `now` + caps + quiet hours (R18). `events.ts` is the only impure boundary, applying these to the DB on session completion. UTC-day convention matches `homeSignals.ts`.
- Patterns to follow: `homeSignals.ts` (pure, node-probe checkable, UTC-day); the honest-pacing "no red verdict" stance (R17); the reward primitives already on the dashboard.
- Test scenarios (all node probes over pure functions):
  - Streak: first session → Active(1); same-day second session → no increment; next-day session → Active(2); skip a day with a freeze token → Frozen→Active, token consumed, count intact; skip with no token → Broken→Active(1) with comeback flag set.
  - Daily goal: goal met flips progress; 7 consecutive met days grants exactly one freeze token; a missed day resets perfect-week but not the streak if a token covers it.
  - Reward: with a fixed seed the selection is deterministic; the rare high-reward tail fires at its configured low rate over N seeds; the real-gains numbers in the payload exactly equal the inputs (no fabrication).
  - Push triggers: streak-at-risk fires only in the evening window when today has no session; respects the daily cap and quiet hours; win-back fires only after a configured lapse; never fires if the user opted out.
  - `tsc` green; `0033` applied + verified live.
- Verification: `recordSessionAction` after a real session updates the streak and returns a reward payload whose numbers match the session's actual harvest.

### Phase B — The Demo Loop (the jury WOW)

### U5. Conversation + recast engine (S2) — the variable reward

- Goal: The market-gap centerpiece and the Variable Reward phase: real adaptive conversation that ends in a recast diff, reusing the speaking stack whole.
- Requirements: R2, R7 (the reward content), R19 (errors → `mistake_log`).
- Dependencies: U2, U4.
- Files: `src/actions/teaching.ts` (extend with `teachingTurnAction` wrapping `speakingTurnAction`), `src/lib/teaching/recast.ts` (build the recast diff from the turn + the target chunks; graph stubbed = chunks hardcoded from curriculum), `src/components/learn/Conversation.tsx` (reuse `Speaking.tsx` VAD/recorder seams), `src/components/learn/RecastDiff.tsx`, probe: `active/probe-recast.mjs`.
- Approach: Reuse the entire speaking pipeline (VAD, `MediaRecorder`, Azure STT/TTS/Pronunciation Assessment, the `speakingTurnAction` round-trip). The teaching turn asks questions engineered to pull a due target chunk out of the learner (roadmap §3d). The recast diff renders "what you said → the natural way" with the delta highlighted. Graph stubbed (target chunks from `curriculum.ts`); the recast still works fully. Errors write to `mistake_log`.
- Patterns to follow: the `Speaking.tsx` continuous-conversation rewrite (single persistent `MediaStream`, fresh recorder per turn, `onSpeakingComplete` callback); the recast/grade JSON-verdict shape from `aiCheck.ts`; degrade-to-text on Azure failure.
- Test scenarios:
  - Probe: given a learner utterance + a target chunk, the recast builder returns a diff that highlights the corrected span and preserves correct spans; an error-free utterance yields an empty diff (praise, no correction).
  - Probe: the turn prompt for a due chunk contains a question engineered to elicit that chunk.
  - Manual (preview, live mic): a multi-turn conversation runs, ends in a recast, and the errors land in `history.mistake_log` with `mode='teaching'`.
  - `tsc` + `build` green.
- Verification: a full spoken conversation + recast works on the preview; this is the demoable slice.

### U6. Frictionless entry + reward reveal + first streak + first milestone

- Goal: Wrap U5 in the Hook: one-tap entry (Trigger→Action), the variable reward reveal (Variable Reward), the streak increment + a first-session milestone (Investment made felt).
- Requirements: R1, R7, R8, R9 (stub: session/words count), R17.
- Dependencies: U4, U5.
- Files: `src/components/learn/SessionEntry.tsx`, `src/components/learn/RewardReveal.tsx`, `src/components/learn/StreakBadge.tsx`, `src/components/learn/MilestoneMoment.tsx`, `src/app/(app)/learn/page.tsx` (compose entry + streak), `src/app/(app)/learn/session/[id]/page.tsx`, probe: `active/probe-reveal-payload.mjs`.
- Approach: `SessionEntry` is a single tap that calls `startOrResumeSessionAction` and routes into the conversation — never a menu, never a blank page (L8). On `completeSessionAction` → `recordSessionAction`, the `RewardReveal` animates the real gains (count-up, reusing the dashboard primitives) inside the variable envelope from `reward.ts`. `StreakBadge` renders the botanical seed→sprout→leaf in `#5D7052` (not a flame) with an at-risk state. `MilestoneMoment` fires the one-time first-conversation bloom. Reduced-motion respected (the dashboard motion convention). After the first win, surface `PushOptIn` (U3) — opt-in at peak dopamine.
- Patterns to follow: `ReadinessRing` count-up + `.reveal` stagger + the milestone bloom pattern (commit 8313625); the `prefers-reduced-motion` gating; the post-win opt-in timing.
- Test scenarios:
  - Probe (pure): the reveal payload built from a session equals the real harvest (words/streak), with the variable envelope chosen by seed — no fabricated numbers (R17).
  - Probe: first-ever session sets `seen_milestones.first_conversation` and the moment fires once; a second session does not re-fire it.
  - Manual: tap-to-start resumes/starts correctly; reveal animates; reduced-motion shows the final state instantly; opt-in appears after the first win, not before.
  - `tsc` + `build` + `i18n:check` green.
- Verification: end-to-end on preview — tap in, converse, see the reward + streak + (first time) the milestone, then the push opt-in.

### Phase C — The Daily Ritual

### U7. Daily loop shell + clickable reader + listening block

- Goal: The input-skewed ritual ([0]-[3] loop) with the reader and listening blocks — the volume of comprehensible input that makes the habit *worth* returning to.
- Requirements: R1, R3.
- Dependencies: U2, U5.
- Files: `src/app/(app)/learn/session/[id]/page.tsx` (the block sequence), `src/app/(app)/learn/reader/page.tsx`, `src/components/learn/Reader.tsx` (tap-word → L1 gloss; save word/expression; word-status stubbed until the graph), `src/components/learn/ListeningBlock.tsx` (reuse Azure TTS + `SequencePlayer`), `src/lib/teaching/reader.ts` (gloss + save-span logic, pure where possible), probe: `active/probe-reader.mjs`.
- Approach: The session runs the loop blocks in order with graceful collapse to output+recast on a short day (R3). The reader is gloss-on-hover/tap (never pre-teach), with save-word and save-span (chunk + sentence context). Listening reuses the existing seekable player. Coverage/word-status are stubbed at a fixed level until Slice 3.
- Patterns to follow: the `SequencePlayer` + `listeningSegments` reuse; the clickable-reader ideation (§3c); gloss-on-hover not pre-teach.
- Test scenarios:
  - Probe: saving a word and saving a span both persist with sentence context; a tap returns a single L1 gloss, a second tap returns the fuller entry.
  - Probe: the loop step machine collapses to `[output,recast]` when the learner picks "short day" and runs full `[warm,input,output,recast]` otherwise.
  - Manual: reader glosses on tap; listening plays; the block sequence advances.
  - `tsc` + `build` green.
- Verification: a full daily loop runs on the preview with reader + listening + conversation + recast.

### U8. Daily-goal + streak surface + "since you were gone" + push triggers wired

- Goal: The visible daily ritual mechanics and the re-engagement triggers — the return-hooks that make the habit daily.
- Requirements: R5, R6, R11, R13, R18.
- Dependencies: U4, U6.
- Files: `src/components/learn/DailyGoalRing.tsx`, `src/components/learn/SinceYouWereGone.tsx`, `src/app/(app)/learn/page.tsx` (compose goal ring + recap + streak), `src/app/api/push/dispatch/route.ts` (Cron target running `pushTriggers.ts` → `send.ts`), `vercel.json` or `vercel.ts` (hourly cron for `/api/push/dispatch`), `src/actions/teachingEngagement.ts` (`getReturnRecapAction`), probe: `active/probe-recap.mjs`.
- Approach: The `/learn` home shows the goal ring (fills toward the daily goal), the streak badge (with at-risk styling in the evening), and the "since you were gone" recap (reviews came due, streak status, next-topic teaser) — all honest, derived from real state. The Cron route runs the **pure** `pushTriggers.ts` over all opted-in users hourly and sends the one due notification each, capped and quiet-hours-aware. Notification bodies localized by the subscriber's `ui_language`.
- Patterns to follow: the `ConsistencyStrip` weekly-framing aesthetic (but this is the teaching streak, not the exam attendance strip — KTD3); Vercel Cron config; the honest-copy guardrail (R17).
- Test scenarios:
  - Probe: the recap for a returning user lists exactly the reviews that came due and the true streak status; for a brand-new user it is empty (no fabricated "welcome back").
  - Probe: the dispatch route, given a fixture set of engagement rows + a fixed `now`, selects the correct due notification per user, sends at most the daily cap, and skips quiet hours + opted-out users.
  - Manual (preview): goal ring fills as sessions complete; evening at-risk styling appears; a cron-triggered streak-at-risk push arrives on the installed PWA.
  - `tsc` + `build` + `i18n:check` green.
- Verification: the daily home shows goal + streak + recap; the hourly cron fires honest pushes to opted-in devices.

### Phase D — The Investment Moat

### U9. Personal Language Graph (harvest → validate → lemmatize → SRS → coverage)

> This is the roadmap's #1 risk and a multi-week subsystem. Specified here at the retention-contract level; **build under its own dedicated `/ce-plan`** (Slice 3). The engagement contract below is what Phases C/E depend on.

- Goal: The Investment phase made real — a per-user known-words/chunks model with SRS + coverage. This is the loss-aversion engine (the accumulating asset) and the source of the climbing words-known number.
- Requirements: R9 (real), R10 (coverage feeds eRVS), R19.
- Dependencies: U2, U7.
- Files: `supabase/migrations/00NN_word_knowledge.sql` (`word_knowledge` table, RLS by user), `src/lib/teaching/graph/harvest.ts`, `lemmatize.ts` (AI lemmatization, batched + content-hash cached), `srs.ts`, `coverage.ts`, `knownWords.ts`, probes for harvest precision.
- Approach (contract only): harvest from **clean AI-generated reader/exercise text first**; **validate harvest precision before wiring coverage/eRVS** (the critical sequencing — a noisy harvest silently corrupts everything); **gate/exclude STT words** until accuracy is measured; AI lemmatization batched + cached. The engagement contract: after a session, `recordSessionAction` (U4) reads the graph's new-words delta so the words-known counter (L4/R9) climbs honestly; coverage gates the reader's difficulty (95–97%); SRS schedules tomorrow's due items that drive the reviews-due push (L5) and the warm-retrieval block.
- Patterns to follow: content-hash caching (the audio cache pattern) for lemmatization; the roadmap §4 isolation rule.
- Test scenarios (contract-level): harvest precision measured on controlled text exceeds the agreed bar before coverage is enabled; words-known delta after a session equals the validated new-known count; STT words never enter the graph in this phase.
- Verification: real per-user words-known climbs; the reader gets real coverage gating; the reviews-due push reflects real SRS due items.

### Phase E — The Retention Payoff Layer

### U10. Progress horizon surfaces (eRVS, Level Portrait, matured milestones)

- Goal: The long-term progress reward — the climbing hero numbers that make "I am getting better" felt daily, now backed by real graph data.
- Requirements: R10, R8 (matured set), R17.
- Dependencies: U9, U6.
- Files: `src/components/learn/LevelPortrait.tsx`, `src/components/learn/VocabHorizon.tsx` (eRVS ring, reuse `ReadinessRing`), extend `src/components/learn/MilestoneMoment.tsx` (level-up, 100/1000 words, streak milestones), `src/lib/teaching/progress.ts` (pure derivations from the graph), probe: `active/probe-progress.mjs`.
- Approach: The Level Portrait fills A2→B1→B2 from can-do checks + coverage. The eRVS Vocabulary Horizon appears **only after calibration data exists** and is labeled "calibrating" until then (R17 / roadmap #1 risk — never present an uncalibrated eRVS to the jury). Matured milestones fire once each. All reuse the dashboard ring/count-up/bloom primitives.
- Patterns to follow: `ReadinessRing` + count-up; the milestone-once `seen_milestones` marker; the honest-metric guardrail.
- Test scenarios:
  - Probe: eRVS surface is hidden/"calibrating" until the calibration gate passes; once passed it shows the real number; it is never fabricated.
  - Probe: each matured milestone fires exactly once (idempotent on `seen_milestones`).
  - Manual: the horizon ring animates; the level portrait reflects real progress.
- Verification: a learner with graph data sees a climbing, honest eRVS + portrait; pre-calibration users see "calibrating" + words-known.

### U11. Cold-start activation (placement + checklist + L1 + Theory Notebook)

- Goal: Convert a brand-new account into an activated daily user fast — the top-of-funnel retention lever and the InfoEducație first-impression.
- Requirements: R15, R16.
- Dependencies: U6, U9 (placement seeds the graph).
- Files: `src/app/(app)/learn/onboarding/page.tsx`, `src/components/learn/GetStartedChecklist.tsx`, `src/lib/teaching/placement.ts` (interest + level, seeds first lesson), `src/app/(app)/learn/notebook/page.tsx` + `src/components/learn/Notebook.tsx` (personal notebook over `mistake_log` + graph + notes; curated theory reader from `src/lib/teaching/theory/` when Alex provides content), probe: `active/probe-placement.mjs`.
- Approach: A ~10-min placement (interest + level) seeds the graph and starts a first lesson on the chosen topic immediately (first-lesson-on-interest — the activation hook). A self-completing checklist orients and dismisses itself. The L1 contrastive layer leans on `profiles.native_language`. The Theory Notebook is the pull reference (personal half over existing data; curated half from MDX once provided), deep-linked from recasts by entry id.
- Patterns to follow: the placement bank/scoring pattern (Phase 2); the self-completing checklist from the dashboard-delight ideation (#6); the L1 layer from Phase 1.
- Test scenarios:
  - Probe: placement maps answers → a seeded level + a chosen topic + a ready first lesson; the checklist derives "done" from real events and dismisses at full completion.
  - Manual: a new account is walked from placement → first conversation in under a few minutes.
- Verification: a fresh account reaches its first reward within minutes; the checklist self-completes.

### Phase F — Depth + consequence-pull

### U12. Error-triggered micro-lessons + scenario role-plays (story-mode gates) + chunk builder

- Goal: Depth that deepens both learning and pull — including consequence-pull (production-to-advance), the most willpower-free production lever.
- Requirements: R2, R8.
- Dependencies: U5, U9.
- Files: `src/lib/teaching/microLessons.ts` (fire a short explanation when an error type recurs, deep-linked to a Theory entry id), `src/components/learn/Scenario.tsx` (role-play with fading scaffolds; not using the target word stalls the plot — consequence-pull), `src/lib/teaching/chunkBuilder.ts`, probe: `active/probe-microlessons.mjs`.
- Approach: Ship the **cheap half of F7** (error-triggered micro-lessons) first; defer the expensive readiness-gated syllabus. Scenario role-plays use story consequence as the production gate ("not using the word stalls the story") — FOMO/consequence without a "now practice" screen. **L9 (light social challenges) is explicitly NOT built here** — flagged as the one extrinsic lever you previously declined; an add-later decision (see Open Questions).
- Patterns to follow: the `aiCheck.ts` verdict shape for error-type detection; the roadmap §3d consequence-pull; deep-link-by-id from recasts.
- Test scenarios:
  - Probe: a recurring error type fires a micro-lesson once per recurrence threshold and links to the correct theory id; a one-off error does not fire one.
  - Probe: in a scenario, omitting the target word returns a "story stalls" branch; using it advances.
  - `tsc` + `build` green.
- Verification: micro-lessons fire on recurring errors and deep-link; a scenario gates progress on production.

---

## Scope Boundaries

### Deferred to follow-up work (own `/ce-plan` when reached)
- U9 (Personal Language Graph) and U10's eRVS calibration are each multi-week subsystems; specified here at the contract level, planned in full separately (matches how every prior roadmap slice got its own plan).
- The readiness-gated grammar **syllabus** (the expensive half of F7) — ship the micro-lesson half (U12) first.
- The curated Theory MDX content (U11) — pending Alex providing the material; the reader/deep-link plumbing is in scope, the content is not.

### Outside this plan's identity (do not build here)
- **L9 — leagues / leaderboards / friend competition.** The extrinsic-social lever you previously rejected for the dashboard. Held out deliberately; revisit only as a conscious, separate decision (Open Questions).
- **Retrofitting streaks/loss-aversion onto exam-prep.** The exam-prep `ConsistencyStrip` stays the calm anti-streak surface (KTD3). The aggressive layer is teaching-only.
- **Second teaching language.** English-only first (roadmap decision) — the graph must be proven on one language before multiplying.
- **Fabricated or pre-calibration metrics anywhere.** Hard guardrail (R17), not a feature toggle.

---

## Risks & Mitigations

- **Aggressive retention reads as manipulative to the jury / learners (your own flag).** Mitigation: the honest-metrics + on-brand-skin + freeze-mercy guardrail (KTD2/R17) — the aggression is in cadence/framing, never in deception; freeze mercy and comeback framing make loss-aversion retain rather than churn. Present the guardrail explicitly in the demo as a design choice.
- **Word-harvest noise poisons coverage AND eRVS (roadmap #1 risk).** Mitigation: validate harvest precision on clean text before wiring coverage/eRVS; gate STT words (U9). Until then the climbing number is the safe **words-known/session count**, not eRVS.
- **Push is net-new and fiddly (VAPID, iOS-PWA-only, deliverability).** Mitigation: `web-push` (standard), the existing PWA as the iOS delivery path, a Node payload-signing probe before any UI, user-set VAPID env vars; the feature degrades to in-app recap (L6) if a user never opts in.
- **eRVS shown too early becomes a jury liability.** Mitigation: hidden/"calibrating" until Slice 4 calibration; headline session-count + recast-acceptance + words-known until then.
- **Solo-founder focus across two surfaces.** Mitigation: one engine, two routes, the `mode` flag; front-load the cheapest WOW (Phase B); the graph (the expensive risk) is de-risked motivationally by banking visible retention value in Phases A–C first.
- **Engagement logic correctness with no test runner.** Mitigation: KTD7 — all streak/goal/reward/trigger logic is pure + node-probe checkable (the `homeSignals.ts` pattern); seeded reward selection makes the variable-ratio deterministic under test.

---

## Open Questions

- **L9 add-later?** Do we ever want a light-social layer (friend streak-saving, weekly challenges)? You declined leagues/leaderboards before; "maximize" here was scoped to solo-aggressive levers. Recommendation: leave deferred; reconsider only after Phase D proves the solo loop sticks. (Resolve before Phase F if at all.)
- **Daily-goal default + streak qualification.** What counts as a "qualifying session" for the streak — any session, or one that hits the daily goal? Recommendation: any started session counts for the streak (lowest friction), the daily goal is the separate, more ambitious ring. (Resolve in U4.)
- **Push cadence + quiet hours defaults.** Max notifications/day and default quiet window before a user customizes. Recommendation: 1/day default (streak-at-risk OR reviews-due OR win-back, in that priority), quiet 22:00–08:00 local, both user-adjustable. (Resolve in U8.)
- **VAPID + cron ownership.** You must create the VAPID keypair and set the three env vars in Vercel, and confirm the hourly cron is enabled — Claude cannot set env vars or enable crons. (Resolve before U3/U8 ship.)
