---
title: "feat: Complete UI localization sweep — interface language for absolutely everything"
type: feat
status: active
date: 2026-07-01
depth: deep
---

# feat: Complete UI localization sweep — interface language for absolutely everything

## Summary

The i18n engine (next-intl, cookie-based, en/ro/es/fr) works end-to-end, but coverage is incomplete: whole surfaces still render hardcoded English regardless of the selected interface language. This plan sweeps **every remaining hardcoded-English UI chrome string** into the catalog system so the interface language governs 100% of the menu/shell/chrome. It is a **wiring + native-quality authoring sweep** — no engine change, no migration, no mechanism rework.

The largest gap is **Teaching Mode / Learn** (26 components + 9 routes, 0% localized). Also uncovered: the **Mistakes hub / drill / library** cluster, **account + shared shell** chrome, **lib-level coaching/pacing** strings, **9 static page titles**, **push notification copy**, and the **marketing landing** page. All four scope forks were confirmed maximal: include Learn, localize the landing, localize chrome but keep proper nouns/content, and author native-quality RO/ES/FR (ES/FR flagged for a native pass).

**The load-bearing distinction throughout: chrome localizes, content does not.** Exercise questions/passages/transcripts/model-answers, AI-generated text, exam proper nouns ("B2 First", "DELE B1"), source-language rubrics (a Spanish DELE rubric is Spanish by design), prompt inputs (`selectorName`/`promptInstruction`), and — critically for Learn — the English learning content (news articles, vocabulary being learned, grammar entry bodies, L1 glosses) all stay verbatim. Only the surrounding UI chrome moves to the interface language.

---

## Problem Frame

**Actual:** The interface-language setting (Settings → save → `NEXT_LOCALE` cookie + `profiles.ui_language` + `revalidatePath`) correctly flips localized surfaces, but a large fraction of the app was built with hardcoded English strings that were never wired to `t()`. A learner who sets Romanian sees a half-Romanian app: nav and settings translate, but the entire Learn tab, the mistakes hub, several account controls, coaching text, page titles, push notifications, and the landing page stay English.

**Desired:** Every UI chrome string in the authenticated app (and the public landing) renders in the selected interface language across en/ro/es/fr, with parity green and correct ICU plurals. Learning/exam **content** is deliberately untouched.

**Not a mechanism bug.** The switch itself works (proven by the surfaces that already localize). This is purely a coverage gap. If, during verification (U13), the setting fails to flip an *already-localized* surface, that is a separate defect that routes to `/ce-debug`, not this plan.

---

## Requirements

- **R1** — 100% of authenticated app UI chrome renders in the selected interface language (en/ro/es/fr). No hardcoded English chrome remains on any swept surface.
- **R2** — Teaching Mode / Learn chrome is fully localized; Learn **learning content** (English article text, vocabulary being learned, L1 glosses, grammar entry bodies) is unchanged.
- **R3** — The marketing landing localizes (follows browser Accept-Language when logged out, since no cookie is set pre-login; follows the in-app setting once logged in).
- **R4** — Exercise/AI content, exam proper nouns, source-language rubrics, and prompt inputs (`selectorName`/`promptInstruction`) stay untranslated.
- **R5** — `npm run i18n:check` stays green (all 4 locales key-parity with en) after every unit; ICU plurals correct (RO `one`/`few`/`other`).
- **R6** — No engine/mechanism change, no migration; English rendering is byte-for-behavior identical to today (source strings move to catalogs without wording changes unless a wording bug is found).
- **R7** — Push notifications render in each subscriber's **stored** language (`profiles.ui_language`), not the cron's request context.
- **R8** — Purely presentational components (no visible text) are **not** touched.

**Success criteria:** a residual-English grep spot-check over the swept surfaces returns zero chrome strings; an end-to-end check (change interface language in Settings → every swept surface flips) passes for at least one non-English locale; `tsc` + `npm run build` + `npm run i18n:check` all green.

---

## Key Technical Decisions

- **KTD1 — Reuse the proven per-namespace catalog system; no new mechanism.** Adding a surface = add keys to a namespace catalog and wire the component with `useTranslations`/`getTranslations`. Adding a *new* namespace = one line in [src/i18n/config.ts](src/i18n/config.ts) `NAMESPACES` (drives `request.ts` merge) + create `messages/<locale>/<ns>.json` for all four locales (the parity script auto-globs `messages/en/*.json`, so no other wiring). Confirmed in [src/i18n/request.ts](src/i18n/request.ts) and `scripts/check-i18n-parity.mjs`.

- **KTD2 — Three new namespaces: `learn`, `landing`, `mistakes`.** Everything else extends existing namespaces (`common`, `settings`, `practice`, `dashboard`, `nav`, `errors`). `learn` holds the entire Teaching Mode surface as nested groups (feed/reader/vocabulary/theory/conversation/reward/onboarding/streak/push) — one file, like `dashboard` holds many nested groups. `landing` holds the marketing page. `mistakes` holds the hub/drill/library cluster. This keeps parallel authoring on disjoint files (the proven acceleration seam) while avoiding namespace sprawl.

- **KTD3 — Chrome-vs-content boundary is per-surface and explicit.** Each unit names exactly what stays English. The single highest-risk case is **Learn**: the app teaches English, so article bodies, headlines, vocabulary lemmas, example sentences, and grammar-entry prose are **content** and stay English; L1 glosses stay in the learner's native language (already computed that way); only the surrounding chrome (buttons, section headers, streak/reward copy, onboarding, empty states) localizes. Apply the original sweep's **R6 discipline**: after each Learn unit, grep-confirm that content strings were NOT wrapped in `t()`.

- **KTD4 — Push copy localizes by the *subscriber's* stored locale.** The cron dispatch ([src/app/api/push/dispatch/route.ts](src/app/api/push/dispatch/route.ts)) has hardcoded English titles/bodies and runs server-to-server with no request cookie. Localize by loading each subscriber's `profiles.ui_language` and calling `getTranslations({ locale, namespace: "learn" })` explicitly per subscriber (next-intl supports an explicit-locale call outside request scope). Falls back to `en` when the column is null.

- **KTD5 — Lib-level strings use the established Translate-injection pattern, not per-component keys.** Pure `lib/study` / `lib/mock` modules that emit user-facing prose (e.g. pacing/coaching text in [src/lib/study/homeSignals.ts](src/lib/study/homeSignals.ts)) receive a translator function passed down from the `"use server"` caller (the exact pattern already used by `rankStudyActions` in [src/lib/study/nextUp.ts](src/lib/study/nextUp.ts), called from [src/actions/study.ts](src/actions/study.ts) via `getTranslations`). Zero ripple to consumers.

- **KTD6 — Static page titles → `generateMetadata`.** The 9 pages with `export const metadata = { title: "..." }` convert to `export async function generateMetadata()` calling `getTranslations(<surface ns>)` and returning `{ title: t("metadata.title") }` — the pattern already in the classroom page. Metadata keys live under a `metadata` group in the page's surface namespace (no new namespace).

- **KTD7 — Author all four locales within each unit; parity green per commit.** The i18n parity gate expects en/ro/es/fr in lockstep. Each unit lands its keys in all four locales (native-quality per the user's choice), so `npm run i18n:check` passes before every push. ES/FR are flagged for a later native-speaker pass; RO is self-reviewable.

- **KTD8 — Presentational components are explicitly out of scope (R8).** `Ring`, `BlobField`, `Botanical`, `ReadinessRing`, `PartnerAvatar`, `Reveal`, `CountUp` (the animation, not its labels), `ScrollTop`, `ScrollProgress`, `Button`/`Card`/`Input`/`Section`/`Select`/`Logo`, `ServiceWorkerRegister`, `Chart` axis geometry — these render no localizable chrome and must not be edited. Touching them is busywork and regression surface.

---

## High-Level Technical Design

### Localization data flow (unchanged by this plan — shown for grounding)

```mermaid
flowchart LR
  Cookie[NEXT_LOCALE cookie / Accept-Language] --> Resolve[resolveLocale]
  Resolve --> Req[request.ts getRequestConfig]
  Config[config.ts NAMESPACES] --> Req
  Files[messages/&lt;locale&gt;/&lt;ns&gt;.json] --> Req
  Req --> Provider[NextIntlClientProvider + getLocale]
  Provider --> SC[Server components: getTranslations ns]
  Provider --> CC[Client components: useTranslations ns]
  SC --> UI[Localized chrome]
  CC --> UI
  Cron[push cron: no request cookie] -. per-subscriber .-> ExplicitT["getTranslations({ locale, ns })"]
  ExplicitT --> Push[Localized push]
```

The plan changes only the **leaf** of this graph: it wires more components into `getTranslations`/`useTranslations` and fills the catalog files. The one non-request path is the push cron (KTD4), which reads locale from the subscriber row instead of the cookie.

### Sweep coverage map (what moves, what stays)

```mermaid
flowchart TB
  subgraph Localize [Chrome → interface language]
    L1[Learn: 26 components + 9 routes]
    L2[Mistakes hub / drill / library]
    L3[Account + shared shell + placement]
    L4[Lib coaching/pacing + 9 page titles]
    L5[Push notification copy]
    L6[Marketing landing]
  end
  subgraph Keep [Content → stays as authored]
    K1[Exercise questions/passages/transcripts]
    K2[AI feedback / model answers]
    K3[Exam proper nouns + source-language rubrics]
    K4[Learn: article text / vocab / glosses / theory bodies]
    K5[Prompt inputs: selectorName / promptInstruction]
  end
```

---

## Scope Boundaries

**In scope:** wiring every hardcoded-English chrome string on the surfaces enumerated in the implementation units into `t()`; creating the `learn`/`landing`/`mistakes` namespaces; authoring native-quality en/ro/es/fr for all new keys; converting 9 static titles to `generateMetadata`; per-subscriber push localization; final verification + residual-English audit.

**Out of scope / stays English by design (R4, KTD3, KTD8):**
- All exercise/AI content, exam proper nouns, source-language rubrics, `selectorName`/`promptInstruction` prompt inputs.
- Learn learning content: article headlines/bodies, vocabulary lemmas + example sentences, grammar Theory entry bodies, L1 glosses.
- Purely presentational components (KTD8 list).

### Deferred to Follow-Up Work
- **Native-speaker QA of ES/FR** at scale (user chose native-quality authoring now + a flagged review later). RO is self-reviewable.
- **A hard CI gate for hardcoded UI strings.** U2 ships a best-effort *audit* script to drive completeness; turning it into a blocking lint with near-zero false positives is a separate hardening task.
- **Localizing the interface-language switcher UX beyond Settings** (the switcher was intentionally removed; language is changed only in Settings — unchanged here).

---

## Implementation Units

Phased A→E. Phases B, C, D are independently shippable. Phase C (Learn) is genuinely multi-session — checkpoint per unit. Each unit lands all four locales and leaves `npm run i18n:check`, `tsc`, and `npm run build` green (KTD7). Since the repo has **no test runner**, every "test scenario" below is a build/parity/probe/characterization check — that is the project's actual verification pattern.

### Phase A — Foundation & guardrail

### U1. Register `learn`, `landing`, `mistakes` namespaces + seed catalogs

- **Goal:** Wire three new namespaces so subsequent units can add keys with parity staying green.
- **Requirements:** R1, R5, R6.
- **Dependencies:** none.
- **Files:**
  - [src/i18n/config.ts](src/i18n/config.ts) — add `"learn"`, `"landing"`, `"mistakes"` to `NAMESPACES`.
  - `messages/en/learn.json`, `messages/en/landing.json`, `messages/en/mistakes.json` — seed with a minimal group so the parity script and `request.ts` load a non-empty tree.
  - `messages/ro/{learn,landing,mistakes}.json`, `messages/es/{...}.json`, `messages/fr/{...}.json` — mirror seeds.
- **Approach:** Add the three names to `NAMESPACES` (drives `request.ts` merge). Create the 12 files (3 namespaces × 4 locales) with a placeholder group each; the parity script auto-globs `messages/en/*.json` so it picks them up with no code change. Confirm `request.ts loadNamespace` fallback still degrades cleanly (a missing key falls back to en, then `{}`).
- **Patterns to follow:** existing per-namespace files under `messages/en/`; `NAMESPACES` array in config.ts.
- **Test scenarios:**
  - `npm run i18n:check` reports the 3 new namespaces and stays green (en/ro/es/fr equal key counts).
  - `npm run build` compiles; `request.ts` resolves the new namespaces without runtime error.
  - Verify a component calling `useTranslations("learn")` for a seed key renders it (smoke check in U7).
  - Test expectation: parity + build gates only — no behavioral change yet.
- **Verification:** three namespaces appear in the parity report; build green.

### U2. Hardcoded-UI audit script (best-effort completeness driver)

- **Goal:** A repeatable scan that lists un-`t()`'d JSX text literals on the target surfaces, to drive the sweep and catch residuals before the jury.
- **Requirements:** R1 (verification aid), success criteria.
- **Dependencies:** U1.
- **Files:** `scripts/check-hardcoded-ui.mjs` (Node stdlib, mirrors `scripts/check-i18n-parity.mjs` shape); optional `package.json` script `ui:audit`.
- **Approach:** Walk a configured allowlist of directories (`src/components/learn`, `src/components` mistakes cluster, `src/app/(app)/learn`, `src/app/page.tsx` + `src/components/landing`), flag JSX text nodes and common string-attribute props (`aria-label`, `placeholder`, `title`, `alt`) that contain a run of ≥2 letter-words and are NOT already inside a `t(...)` call. Emit a candidate list grouped by file. Best-effort (will have false positives on content strings by design — those are the reviewer's cue to confirm the content boundary, not to wrap them). Not a blocking gate.
- **Patterns to follow:** `scripts/check-i18n-parity.mjs` (readdir/readFile stdlib, no deps); the "node-probe checkable, import-free" convention.
- **Test scenarios:**
  - Running it against the current tree lists the known-English Learn/mistakes/landing strings (sanity: non-empty).
  - Running it against an already-localized surface (e.g. `src/components/speaking`) yields few/zero hits (low false-positive on wired code).
  - Test expectation: it is a tool, not a feature — verified by its output being useful, not by assertions.
- **Verification:** the script runs and its output is used as the U3–U11 worklist; re-running after each phase shows the phase's surfaces drained.

### Phase B — Exam-prep chrome gaps (completes the authenticated exam side)

### U3. Mistakes / drill / library cluster → `mistakes` namespace

- **Goal:** Localize the densest remaining exam-prep chrome (~37 strings in the hub alone).
- **Requirements:** R1, R4, R5.
- **Dependencies:** U1.
- **Files:** [src/components/DashboardMistakesHub.tsx](src/components/DashboardMistakesHub.tsx), [src/components/MistakeLibrary.tsx](src/components/MistakeLibrary.tsx), [src/components/MiniDrillPanel.tsx](src/components/MiniDrillPanel.tsx), [src/components/MistakePracticeSession.tsx](src/components/MistakePracticeSession.tsx), [src/components/SimilarMistakePracticeSession.tsx](src/components/SimilarMistakePracticeSession.tsx), [src/components/MistakeDismissButton.tsx](src/components/MistakeDismissButton.tsx), [src/components/AttemptDeleteButton.tsx](src/components/AttemptDeleteButton.tsx), [src/components/DrillSetDeleteButton.tsx](src/components/DrillSetDeleteButton.tsx), [src/components/DrillSourceText.tsx](src/components/DrillSourceText.tsx); `messages/*/mistakes.json`.
- **Approach:** `useTranslations("mistakes")` in each client component (add `getTranslations` where a server component). Keep item keys, exercise content, and any rendered mistake *answer text* verbatim (R4) — only labels/headers/buttons/empty-states/confirmations localize. ICU-pluralize counts ("N mistakes", "N due").
- **Patterns to follow:** an already-localized dense component (e.g. diagnostics `StatCards`); existing `dashboard.json` nested-group shape.
- **Test scenarios:**
  - Set locale=ro → the mistakes hub header, mode tabs, drill controls, delete/dismiss confirmations render Romanian; a mistake's stored answer text stays as authored.
  - Count strings ("3 mistakes") pluralize per locale (RO few/other).
  - `npm run i18n:check` green; `tsc` green.
  - Grep confirms no exercise/answer content wrapped in `t()`.
- **Verification:** hub + drill + library fully Romanian with content intact; parity green.

### U4. Shared review & exercise chrome → `practice` / `common`

- **Goal:** Localize review-flow chrome shared across practice and mistakes.
- **Requirements:** R1, R4, R5.
- **Dependencies:** U1.
- **Files:** [src/components/AnswerExplanations.tsx](src/components/AnswerExplanations.tsx), [src/components/ScoreSummary.tsx](src/components/ScoreSummary.tsx), [src/components/ReviewRenderer.tsx](src/components/ReviewRenderer.tsx), [src/components/ExerciseRenderer.tsx](src/components/ExerciseRenderer.tsx) (labels only — the switch dispatch is not text), [src/components/ui/ConfirmDialog.tsx](src/components/ui/ConfirmDialog.tsx); `messages/*/practice.json` (review group) + `messages/*/common.json` (dialog/buttons).
- **Approach:** Localize section labels ("Explanation", "Your answer", "Correct answer", score labels), generic confirm/cancel in `ConfirmDialog`. Keep the AI explanation text and the answer values themselves verbatim (R4 — those are content already produced by the explanation engine, and are already L1-translated when the toggle is on). `ConfirmDialog` gets `common.confirm`/`common.cancel` defaults but still accepts prop overrides.
- **Patterns to follow:** existing `common.json` action keys; `ExerciseHeader` localization already in place.
- **Test scenarios:**
  - Review a submitted paper in ro → explanation panel labels + score summary render Romanian; the explanation body (content) unchanged.
  - `ConfirmDialog` with no label props shows localized confirm/cancel; with props shows the props.
  - Parity + build green.
- **Verification:** review chrome localized; content intact.

### U5. Account controls, shared shell, placement → `settings` / `common` / `nav` / `practice`

- **Goal:** Close the remaining authenticated chrome gaps outside Learn.
- **Requirements:** R1, R5.
- **Dependencies:** U1.
- **Files:** [src/components/AccountDataControls.tsx](src/components/AccountDataControls.tsx), [src/components/AccountSecurity.tsx](src/components/AccountSecurity.tsx) → `settings`; [src/components/PaperShell.tsx](src/components/PaperShell.tsx) (footer/shell text), [src/components/ui/NavPill.tsx](src/components/ui/NavPill.tsx) / [src/components/ui/BottomTabBar.tsx](src/components/ui/BottomTabBar.tsx) / [src/components/ui/SettingsNavButton.tsx](src/components/ui/SettingsNavButton.tsx) (any residual literals — most labels already arrive as localized props) → `nav`/`common`; [src/components/placement/PlacementRunner.tsx](src/components/placement/PlacementRunner.tsx) → `practice` (placement group). `messages/*/{settings,common,nav,practice}.json`.
- **Approach:** Wire remaining literals. For nav components, confirm labels come from the already-localized `links` array (they do) and only wrap any stray static text (aria-labels, "Log out" fallback). Account controls (data export, delete-account confirmation, change-password/email chrome) localize; the typed-confirmation *value* the user must type stays literal.
- **Patterns to follow:** existing `settings.json`; the `(app)` layout passing localized nav labels.
- **Test scenarios:**
  - Account page in ro → data-export + delete-account chrome Romanian; the delete confirmation still requires the exact typed string.
  - Placement flow in ro → instructions/buttons Romanian; MCQ items (content) unchanged.
  - Nav/shell show no English residuals at any locale.
  - Parity + build green.
- **Verification:** every authenticated non-Learn surface localized.

### U6. Lib-level coaching/pacing strings + 9 static page titles

- **Goal:** Localize the deliberately-English lib islands (chrome only) and the remaining static titles.
- **Requirements:** R1, R4, R5, KTD5, KTD6.
- **Dependencies:** U1.
- **Files:** [src/lib/study/homeSignals.ts](src/lib/study/homeSignals.ts) (pacing/coaching prose via injected translator), any remaining surfaced strings in [src/lib/study/nextUp.ts](src/lib/study/nextUp.ts)/`planner`-style modules; the calling `"use server"` action [src/actions/study.ts](src/actions/study.ts) (pass `t`); the 9 pages with `export const metadata` (convert to `generateMetadata`) + `metadata` groups added to their surface namespaces.
- **Approach:** For lib prose, add a `Translate`/`t` parameter to the pure function and build the string from keys (mirror `rankStudyActions`); the server action supplies `getTranslations(...)`. Do NOT localize interpolated *skill/part proper-noun labels* or exam terminology (R4) — pass those through as data. For titles, replace the static export with an async `generateMetadata` returning `{ title: t("metadata.title") }`.
- **Patterns to follow:** `rankStudyActions(input, t)` in [src/lib/study/nextUp.ts](src/lib/study/nextUp.ts) + its call in [src/actions/study.ts](src/actions/study.ts); `generateMetadata` in the classroom page.
- **Test scenarios:**
  - Home/pacing coaching text renders Romanian in ro; the injected weak-skill *part name* still appears (proper noun, untranslated).
  - Each of the 9 pages shows a localized `<title>` in ro (browser tab / metadata probe).
  - `tsc` green (the injected-translator signature change compiles at all call sites); parity green.
  - Test expectation for the metadata conversion: title string differs by locale; no behavioral change to page body.
- **Verification:** no English coaching prose or static titles remain; proper nouns intact.

### Phase C — Learn / Teaching Mode (the large phase; checkpoint per unit)

> **KTD3 boundary applies to every unit here.** After each, grep-confirm that article text, vocabulary lemmas/examples, grammar-entry bodies, and L1 glosses were NOT wrapped in `t()`. The app teaches English; only chrome localizes.

### U7. Learn feed surface → `learn` namespace (feed group)

- **Goal:** Localize the feed/home entry to Learn.
- **Requirements:** R1, R2, R5.
- **Dependencies:** U1.
- **Files:** [src/components/learn/ExploreFeed.tsx](src/components/learn/ExploreFeed.tsx), [src/components/learn/NewsCard.tsx](src/components/learn/NewsCard.tsx), [src/components/learn/GetStartedChecklist.tsx](src/components/learn/GetStartedChecklist.tsx), [src/components/learn/SinceYouWereGone.tsx](src/components/learn/SinceYouWereGone.tsx), [src/components/learn/LevelPortrait.tsx](src/components/learn/LevelPortrait.tsx), [src/components/learn/VocabHorizon.tsx](src/components/learn/VocabHorizon.tsx), [src/components/learn/DailyGoalRing.tsx](src/components/learn/DailyGoalRing.tsx), [src/components/learn/StreakBadge.tsx](src/components/learn/StreakBadge.tsx), [src/components/learn/SessionEntry.tsx](src/components/learn/SessionEntry.tsx), [src/app/(app)/learn/page.tsx](src/app/(app)/learn/page.tsx); `messages/*/learn.json`.
- **Approach:** `useTranslations("learn")` (feed group) for search placeholder, tab labels ("Discover"/"Vocabulary"), "For you"/"Latest on …" headers, empty states, checklist steps, streak/goal labels. Article **titles, topics, source names** stay content (English/publisher). The "why you're seeing this" chip localizes; the topic it names stays as data.
- **Patterns to follow:** an already-localized feed-like server+client pair; `dashboard.json` group nesting.
- **Test scenarios:**
  - Learn feed in ro → search bar, tabs, section headers, checklist, streak chip Romanian; article cards keep English headlines + publisher.
  - Goal/streak counts pluralize (RO).
  - Parity + build green; content grep clean.
- **Verification:** feed chrome Romanian, article content English.

### U8. Learn reader + vocabulary + theory → `learn` namespace

- **Goal:** Localize the reading, vocabulary, and theory surfaces.
- **Requirements:** R1, R2, R5.
- **Dependencies:** U1 (U7 recommended first for shared keys).
- **Files:** [src/components/learn/ArticleReader.tsx](src/components/learn/ArticleReader.tsx), [src/components/learn/Reader.tsx](src/components/learn/Reader.tsx), [src/components/learn/ListeningBlock.tsx](src/components/learn/ListeningBlock.tsx), [src/components/learn/VocabularyTab.tsx](src/components/learn/VocabularyTab.tsx), [src/components/learn/TheoryList.tsx](src/components/learn/TheoryList.tsx), [src/components/learn/TheoryEntryView.tsx](src/components/learn/TheoryEntryView.tsx), [src/app/(app)/learn/read/[id]/page.tsx](src/app/(app)/learn/read/[id]/page.tsx) + its `loading.tsx`, [src/app/(app)/learn/theory/page.tsx](src/app/(app)/learn/theory/page.tsx), [src/app/(app)/learn/theory/[id]/page.tsx](src/app/(app)/learn/theory/[id]/page.tsx); `messages/*/learn.json`.
- **Approach:** Localize reader chrome ("Talk about this", "Save word", tap-to-gloss hint, "More", saved-status labels, reading-time), vocabulary tab headers/filters/empty-state/"Review N", theory list search + level chips + grammar-area select + "Related". **Content that stays English:** article body, gloss target word + example (glosses' L1 translation is already the learner's native language, not the UI locale — leave it), grammar Theory entry **bodies** (authored English content), vocabulary lemmas.
- **Patterns to follow:** TheoryList's existing feed-style chrome; `ExerciseHeader` localization.
- **Test scenarios:**
  - Article reader in ro → all buttons/hints Romanian; article paragraphs English; tapping a word shows the gloss (L1) unchanged.
  - Theory list in ro → search/filters/headers Romanian; entry body English; "Related" localized.
  - Vocabulary tab in ro → headers/filters/"Review N" (pluralized) Romanian; saved English words listed as-is.
  - Parity + build green; content grep clean.
- **Verification:** reader/vocabulary/theory chrome localized, learning content English.

### U9. Learn conversation + review + reward → `learn` namespace

- **Goal:** Localize the "Talk about this" conversation loop and reward/review surfaces.
- **Requirements:** R1, R2, R5.
- **Dependencies:** U1.
- **Files:** [src/components/learn/Conversation.tsx](src/components/learn/Conversation.tsx), [src/components/learn/TalkRunner.tsx](src/components/learn/TalkRunner.tsx), [src/components/learn/RecastDiff.tsx](src/components/learn/RecastDiff.tsx), [src/components/learn/RewardReveal.tsx](src/components/learn/RewardReveal.tsx), [src/components/learn/MilestoneMoment.tsx](src/components/learn/MilestoneMoment.tsx), [src/components/learn/ReviewRunner.tsx](src/components/learn/ReviewRunner.tsx), [src/components/learn/WarmRetrieval.tsx](src/components/learn/WarmRetrieval.tsx), [src/components/learn/SessionFlow.tsx](src/components/learn/SessionFlow.tsx), [src/app/(app)/learn/talk/[id]/page.tsx](src/app/(app)/learn/talk/[id]/page.tsx), [src/app/(app)/learn/review/page.tsx](src/app/(app)/learn/review/page.tsx), [src/app/(app)/learn/session/page.tsx](src/app/(app)/learn/session/page.tsx); `messages/*/learn.json`.
- **Approach:** Localize phase labels, prompts/instructions chrome ("Recording…", "Done speaking", "End conversation"), reward/milestone copy, review-runner controls. **Content that stays as-is:** the recast's `said`/`natural` example spans and the model's correction note (that is AI-produced English learning content), the conversation transcript, and the article-seeded examiner turns (English). Reuse `practice.speaking` keys where the reused Speaking chrome already provides them (avoid duplicating).
- **Patterns to follow:** the reused `Speaking.tsx` already localized via `practice.speaking`; RewardReveal's prop-driven shape.
- **Test scenarios:**
  - Talk flow in ro → phase/status/buttons Romanian; recast diff shows the English correction content; reward copy Romanian.
  - Review runner in ro → controls Romanian; the item under review (content) English.
  - Parity + build green; content grep clean.
- **Verification:** conversation/reward/review chrome localized; recast + transcript content English.

### U10. Learn onboarding + engagement + push copy → `learn` namespace + cron

- **Goal:** Localize onboarding, streak/engagement copy, and push notifications (per-subscriber locale).
- **Requirements:** R1, R2, R5, R7, KTD4.
- **Dependencies:** U1, U7 (shared streak keys).
- **Files:** [src/components/learn/OnboardingFlow.tsx](src/components/learn/OnboardingFlow.tsx), [src/app/(app)/learn/onboarding/page.tsx](src/app/(app)/learn/onboarding/page.tsx), the `PushOptIn` banner component, streak/reward/eRVS surfaced copy in [src/lib/teaching/retention/](src/lib/teaching/retention/) (via injected translator per KTD5 where the string is emitted from a pure module), and the cron [src/app/api/push/dispatch/route.ts](src/app/api/push/dispatch/route.ts) hardcoded titles/bodies; `messages/*/learn.json` (onboarding + push groups).
- **Approach:** Onboarding interest/level steps + checklist localize (interest *labels* localize as chrome; the derived feed *topic query* stays English data). For push: move the three trigger copies (`streak-at-risk`, reviews-due, win-back) to `learn.push.*` keys; in the cron, per subscriber load `profiles.ui_language`, call `getTranslations({ locale: uiLang ?? "en", namespace: "learn" })`, and build title/body from keys (ICU interpolation for counts). Falls back to `en` on null.
- **Patterns to follow:** `getTranslations({ locale, namespace })` explicit-locale form (next-intl server API); the cron's existing per-subscriber loop already selects engagement columns — add `ui_language` to the select.
- **Test scenarios:**
  - Onboarding in ro → steps/buttons Romanian; the chosen interest still maps to an English feed topic.
  - Cron probe: a subscriber with `ui_language='ro'` gets a Romanian push title/body; `ui_language=null` gets English; a `fr` subscriber gets French — verified via a node/probe calling the trigger builder with fixture locales (import-free/probeable per the repo convention).
  - Parity + build green.
- **Verification:** onboarding + push localized per subscriber; engagement counts pluralized.

### Phase D — Marketing landing

### U11. Landing page + landing components → `landing` namespace

- **Goal:** Localize the public marketing surface.
- **Requirements:** R1, R3, R5.
- **Dependencies:** U1.
- **Files:** [src/app/page.tsx](src/app/page.tsx), and the text-bearing landing components: [src/components/landing/LiveMarkDemo.tsx](src/components/landing/LiveMarkDemo.tsx), [src/components/landing/ExamConstellation.tsx](src/components/landing/ExamConstellation.tsx), [src/components/landing/FeatureStrip.tsx](src/components/landing/FeatureStrip.tsx), [src/components/landing/FreshMarquee.tsx](src/components/landing/FreshMarquee.tsx), [src/components/landing/HowItWorks.tsx](src/components/landing/HowItWorks.tsx), [src/components/landing/JourneyShowcase.tsx](src/components/landing/JourneyShowcase.tsx), [src/components/landing/JourneyPaperCard.tsx](src/components/landing/JourneyPaperCard.tsx), [src/components/landing/SpeakingShowcase.tsx](src/components/landing/SpeakingShowcase.tsx), [src/components/landing/ScopeChips.tsx](src/components/landing/ScopeChips.tsx), [src/components/landing/FaqAccordion.tsx](src/components/landing/FaqAccordion.tsx), [src/components/landing/StickyCta.tsx](src/components/landing/StickyCta.tsx), [src/components/landing/HeroOrbs.tsx](src/components/landing/HeroOrbs.tsx) (labels), [src/components/landing/CountUp.tsx](src/components/landing/CountUp.tsx) (surrounding labels, not the animation); `messages/*/landing.json`.
- **Approach:** `useTranslations("landing")` for hero copy, section headings, feature strip, how-it-works steps, FAQ Q&A, CTA, scope chips ("9 exams · A1–C2 · marked instantly · free" — localize the words, keep the exam facts). The in-language demo variants (Spanish/French question stems already in-language) stay as content. Keep honesty: no fabricated metrics introduced. **Note (R3):** logged-out visitors have no `NEXT_LOCALE` cookie, so the landing follows Accept-Language; document this in the namespace file header comment so it isn't mistaken for a bug.
- **Patterns to follow:** existing landing chrome that already reads a couple of keys; `ScopeChips` current structure.
- **Test scenarios:**
  - Landing with `Accept-Language: ro` → hero/sections/FAQ/CTA Romanian; the multilingual demo stems stay in their language; scope facts intact.
  - Landing with `Accept-Language: es`/`fr` → localized; en default when neither.
  - Parity + build green; no fabricated-metric strings added.
- **Verification:** landing localizes by browser locale; content/honesty preserved.

### Phase E — Verification lock

### U12. Native-quality pass, residual-English audit, end-to-end verification

- **Goal:** Prove 100% coverage and lock parity; hand off ES/FR for native review.
- **Requirements:** R1, R5, R8, success criteria.
- **Dependencies:** U3–U11.
- **Files:** all new `messages/*` catalogs (review pass); a short `docs/` note listing ES/FR keys flagged for native review; no code changes expected beyond fixes surfaced by the audit.
- **Approach:** (1) Re-run `scripts/check-hardcoded-ui.mjs` over every swept surface → zero *chrome* candidates (remaining hits must all be confirmed content per KTD3, annotated). (2) `npm run i18n:check` green; spot-check RO plural forms (`one`/`few`/`other`). (3) End-to-end: set interface language to ro (and one of es/fr) in Settings and walk Learn + mistakes + account + landing (logged in) confirming every chrome string flips. (4) Compile a list of ES/FR keys for a native-speaker pass (RO self-reviewed). (5) Confirm R8: diff shows no presentational-only component (KTD8 list) was edited.
- **Patterns to follow:** the original sweep's R6 grep discipline; `npm run i18n:check`.
- **Test scenarios:**
  - Audit script returns zero unresolved chrome candidates on swept surfaces.
  - `tsc` + `npm run build` + `npm run i18n:check` all green.
  - Manual locale-flip walkthrough: no English chrome on any swept surface in ro; content unchanged.
  - `git diff --name-only` contains none of the KTD8 presentational components.
- **Verification:** coverage proven, parity locked, ES/FR review list produced.

---

## Risks & Mitigations

- **Content-vs-chrome misclassification (highest risk).** Wrapping learning/exam content in `t()` would break "Learn teaches English" and corrupt exercise content. *Mitigation:* explicit per-unit boundary (KTD3), the R6 grep after every Learn unit, and the U12 audit that treats content hits as expected-and-annotated, not to-wrap.
- **Push cron locale (R7).** Using request context instead of the subscriber row would send everyone English. *Mitigation:* KTD4 — explicit `getTranslations({ locale, ns })` per subscriber, `en` fallback, probe-tested with fixture locales.
- **Parity drift at scale.** Hundreds of new keys across 4 locales. *Mitigation:* KTD7 — author all four per unit, `npm run i18n:check` gate before every push; RO plural categories verified.
- **ES/FR translation quality.** Auto-authored at volume. *Mitigation:* user-chosen native-quality authoring now + a flagged native-review list (U12); RO self-reviewed.
- **Volume → multi-session.** Phase C especially. *Mitigation:* independently-shippable phases, per-unit commits, checkpoint discipline (as in prior sweeps).
- **Logged-out landing follows Accept-Language, not the in-app setting.** A UX subtlety, not a bug. *Mitigation:* documented in the `landing` namespace header (R3) and U11 notes.
- **`tsc`-silent gaps.** Wrapping a string in `t()` is not type-checked for key existence at the call site the way a `Record` is; a typo'd key silently falls back to en. *Mitigation:* the U2/U12 audit + parity + a manual locale-flip walkthrough are the real coverage checks, not the compiler.

---

## Dependencies / Prerequisites

- next-intl (installed), the existing catalog/parity infrastructure. No new dependency, no migration, no env var, no CSP change (all same-origin catalog files).
- No Supabase change except **reading** `profiles.ui_language` in the push cron (column already exists since Phase 0b).

---

## Execution Posture

- **Characterization-by-parity, not test-first:** the repo has no test runner. The verification loop for every unit is `tsc` → `npm run i18n:check` → `npm run build`, plus targeted node probes for the push-locale builder (U10) and a manual locale-flip walkthrough at U12. Reflect this in each unit rather than inventing `.test.ts` files.
- **Optional parallelization (execution-time, requires explicit authorization):** Phase C is large. The original i18n sweep accelerated with parallel worktree agents on **disjoint namespace files**. That option is available for U7–U11 but only if the user authorizes agent spawns at build time (the environment defaults to inline execution). Default is inline, per-unit, checkpointed.
- **English byte-behavior preservation (R6):** move source strings into catalogs verbatim; do not reword English while localizing unless a genuine copy bug is found (note it separately if so).
