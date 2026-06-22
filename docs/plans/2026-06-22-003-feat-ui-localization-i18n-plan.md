---
title: "feat: Localize the whole app UI (real interface language switching)"
type: feat
status: active
date: 2026-06-22
depth: deep
---

# feat: Localize the whole app UI (real interface language switching)

## Summary

Make the interface actually change language when the learner picks an Interface language in Settings. Today [`profiles.ui_language`](src/lib/profile/types.ts) is stored but **read by nothing** — there is no i18n system (no `next-intl`, no `[locale]` routes, no message catalogs), so the setting is inert and every label is hardcoded English (e.g. the nav in [src/app/(app)/layout.tsx](src/app/(app)/layout.tsx#L10-L16)).

This plan installs a real translation layer (next-intl, cookie-based / **no route restructure**), sweeps the whole app's static UI text into message catalogs, ships **native-quality** translations for English, Romanian, Spanish, and French, and wires a language switcher that updates the cookie + `profiles.ui_language`.

**Out of scope (hard boundary):** exercise content and AI feedback stay English — that is English-learning material, and the learner's *native-language explanations* layer (Phase 1) already handles L1 there. This plan localizes the **app chrome only**, never generated content.

---

## Problem Frame

- **Now:** The Settings "Interface language" dropdown (~70 options) saves a code to `profiles.ui_language`. Nothing consumes it. The UI is 100% English regardless. Users who change it see no effect — a broken-feeling setting.
- **Want:** Picking a language re-renders the whole app chrome in that language, accurately and without a stilted machine-translated feel, and the choice persists across sessions and devices.
- **Why now:** It is the unbuilt "native-language UI" half of [roadmap.md Phase 1, item 5](docs/roadmap.md#L78), and it is expansion infrastructure (same layer every future exam/language reuses).

---

## Requirements

- **R1.** Changing the Interface language re-renders the app chrome in the chosen language on the next navigation/load, server-side (no flash of English).
- **R2.** The choice persists: it survives reload, logout/login, and a different device (backed by `profiles.ui_language`), with a cookie as the fast SSR source of truth.
- **R3.** Supported languages ship with **human/native-quality** translations — accurate, idiomatic, correct register; **no raw machine-translation output**. Initial set: English (source), Romanian, Spanish, French.
- **R4.** Correct pluralization and interpolation per language (e.g. Romanian's multi-form plurals, French gender/elision) via ICU message format — counts and inserted values must read naturally.
- **R5.** The Settings language dropdown lists only supported locales (native names, e.g. "Română"), not the inert ~70.
- **R6.** Exercise content and AI-generated feedback remain English and are never passed through the UI translation layer.
- **R7.** An unsupported/missing key or locale falls back to English gracefully (never a blank label or a raw key like `nav.home`).
- **R8.** `<html lang>` reflects the active locale (accessibility / SEO correctness).

**Traceability:** R1/R2/R8 → U1, U2. R3/R4 → U3, U10. R5 → U4, U10. R6 → cross-cutting rule enforced in every sweep unit (U5–U9). R7 → U1, U3.

---

## Key Technical Decisions

### KTD1 — next-intl in cookie-based "no i18n routing" mode (not `[locale]` routes)

next-intl supports an App-Router setup **without** locale-prefixed URLs: the active locale comes from a cookie (`NEXT_LOCALE`), resolved server-side in `getRequestConfig`, with `<NextIntlClientProvider>` in the root layout. Chosen because:
- **No route restructure.** The app has many route groups (`(app)`, `(auth)`, `print/`) and ~35 pages; moving everything under `app/[locale]/` is a large, risky refactor right before a jury demo. Cookie mode avoids it entirely.
- **ICU quality (serves R3/R4).** next-intl's ICU plural/select/number/date formatting is the main defense against the "google-translated" feel — it lets the *translator* express Romanian/French plural and gender rules natively instead of the code concatenating fragments. This is the single biggest quality lever and is hard to hand-roll correctly.
- **Typed messages + tooling.** Catalog as the contract, missing-key detection, server + client `useTranslations`.

*Alternative considered:* a hand-rolled dictionary + React context (no dependency). Rejected as the primary engine because it would require hand-implementing ICU plural rules to hit R4 quality; the dependency cost of next-intl buys exactly the quality the user prioritized. (If next-intl integration proves problematic in cookie mode, this is the documented fallback — the catalog structure in U3 is library-agnostic JSON, so a swap would not re-do the string sweep.)

### KTD2 — Cookie is the SSR source of truth; profile is the durable backstop

Reading `profiles.*` in the root layout on every navigation adds a Supabase round-trip the layout deliberately avoids today (it uses `getClaims()` for exactly this reason — see [layout comment](src/app/(app)/layout.tsx#L23-L25)). So: locale resolution order is **cookie → `profiles.ui_language` (seed cookie if missing) → `Accept-Language` (supported only) → `en`**. The cookie is set both on login-seed and on every save, so steady-state reads cost zero DB calls. The profile write makes it cross-device durable (R2).

### KTD3 — Translate static chrome only; content stays English (R6)

The translation layer wraps **only** author-time static strings (nav, buttons, headers, form labels, empty/error states, settings copy). Anything derived from `exercise`, `history`, AI feedback, transcripts, or model output is rendered verbatim in English. Enforced by convention + review: `t()` keys are literal and known at build time; never `t(someVariable)` over content.

### KTD4 — English catalog is the single source of truth; other locales derive from it

`messages/en.json` defines the canonical key set and namespaces. RO/ES/FR are authored against it. A missing key in a non-EN catalog falls back to EN (R7). A small key-parity check (script or test) prevents drift.

---

## High-Level Technical Design

### Locale resolution (per request, server-side)

```mermaid
flowchart TD
  A[Incoming request] --> B{NEXT_LOCALE cookie set\n& supported?}
  B -- yes --> L[Use cookie locale]
  B -- no --> C{profiles.ui_language\nsupported?}
  C -- yes --> S[Seed cookie from profile] --> L
  C -- no --> D{Accept-Language\nmatches a supported locale?}
  D -- yes --> L2[Use best match] --> L
  D -- no --> E[Fallback: en] --> L
  L --> F[getRequestConfig loads messages/LOCALE.json]
  F --> G[NextIntlClientProvider in root layout\nhtml lang = locale]
  G --> H[Server & client components call t key]
```

### Switching language (write path)

```mermaid
sequenceDiagram
  participant U as User (Settings / switcher)
  participant A as setLocaleAction (server)
  participant CK as NEXT_LOCALE cookie
  participant DB as profiles.ui_language
  U->>A: choose "ro"
  A->>CK: set cookie (httpOnly=false, 1y)
  A->>DB: upsert ui_language = "ro"
  A-->>U: revalidate / redirect
  Note over U: next render resolves locale=ro from cookie → whole chrome in Romanian
```

---

## Output Structure (new i18n surface)

```
src/i18n/
  config.ts        # SUPPORTED_LOCALES, DEFAULT_LOCALE, native names
  request.ts       # next-intl getRequestConfig (reads cookie, loads catalog)
  locale.ts        # get/resolve/set locale helpers (cookie + profile + Accept-Language)
messages/
  en.json          # source-of-truth key set (all namespaces)
  ro.json
  es.json
  fr.json
src/components/ui/
  LanguageSwitcher.tsx   # client control -> setLocaleAction
```

Per-unit `**Files:**` remain authoritative; this tree is the intended shape.

---

## Implementation Units

Grouped into four phases: **A. Infra** (U1–U3) · **B. Switcher + global chrome** (U4) · **C. String sweep** (U5–U9) · **D. Translations + quality gate** (U10).

> Cross-cutting rule for all sweep units (U5–U9): replace **static** English strings with `t("namespace.key")` and add the key to `messages/en.json`. **Never** wrap content derived from `exercise`/`history`/AI output (R6/KTD3). When a string interpolates a count or value, use an ICU message (`{count, plural, ...}`), not string concatenation (R4).

### U1. Install + configure next-intl (cookie / no-routing mode)

- **Goal:** Boot the app with next-intl resolving a locale from a cookie, with messages available to server + client components and `<html lang>` set.
- **Requirements:** R1, R7, R8.
- **Dependencies:** none.
- **Files:** `package.json` (add `next-intl`), `next.config.js` (wrap with `createNextIntlPlugin`), `src/i18n/request.ts` (new), `src/i18n/config.ts` (new — `SUPPORTED_LOCALES = ["en","ro","es","fr"]`, `DEFAULT_LOCALE = "en"`, native-name map), `src/app/layout.tsx` (wrap children in `NextIntlClientProvider`, set `lang` on `<html>`), `messages/en.json` (minimal seed so boot works).
- **Approach:** Use next-intl's "App Router without i18n routing" setup. `getRequestConfig` calls the U2 resolver to get the active locale, then dynamically imports `messages/${locale}.json` with an EN fallback on import failure. Keep the existing CSP/headers untouched (i18n is server-render only — no new external origin).
- **Patterns to follow:** mirror the existing root-layout structure in [src/app/layout.tsx](src/app/layout.tsx); config-module style like [src/i18n/config.ts] mirrors [src/lib/profile/types.ts](src/lib/profile/types.ts) constants.
- **Test scenarios:**
  - Happy: with no cookie, app renders in `en`; `<html lang="en">`.
  - Edge: `NEXT_LOCALE=ro` cookie → app renders `ro`; `<html lang="ro">`.
  - Error/fallback (R7): cookie set to an unsupported `de` → resolver returns `en`, no crash, no raw keys.
  - `Test expectation:` add `messages/en.json` smoke assertion that the file parses and the provider mounts.
- **Verification:** `npm run build` green; loading any page with a `ro` cookie shows the (seeded) translated nav; unsupported cookie degrades to English.

### U2. Locale resolution + persistence (cookie ↔ profile ↔ Accept-Language)

- **Goal:** One authority for "what locale is active" (read) and "change the locale" (write), honoring KTD2's resolution order without adding a DB read to steady-state renders.
- **Requirements:** R1, R2.
- **Dependencies:** U1.
- **Files:** `src/i18n/locale.ts` (new — `resolveLocale()` for `getRequestConfig`, `getActiveLocale()` helper, `SUPPORTED_LOCALES` guard), `src/actions/profile.ts` (on `updateProfileAction`, when `uiLanguage` changes, set the `NEXT_LOCALE` cookie), new `setLocaleAction` (cookie + `profiles.ui_language` upsert + `revalidatePath("/", "layout")`), optionally `src/middleware.ts` (seed cookie from `Accept-Language` on first unauthenticated hit — only if it doesn't complicate the existing auth middleware; otherwise resolve in `getRequestConfig`).
- **Approach:** Resolution order = cookie → profile (seed cookie) → Accept-Language (supported only) → `en`. The profile read happens **only** when the cookie is absent (first session), so steady state is cookie-only. `setLocaleAction` is the single write path used by the switcher and Settings; it validates against `SUPPORTED_LOCALES` (reuse/extend `uiLanguageSchema`).
- **Patterns to follow:** server-action shape + Zod validation in [src/actions/profile.ts](src/actions/profile.ts); cookie API via `next/headers`.
- **Test scenarios:**
  - Happy: `setLocaleAction("ro")` sets cookie AND upserts `profiles.ui_language="ro"`.
  - Precedence: cookie `es` + profile `ro` → resolver returns `es` (cookie wins).
  - Seed: no cookie + profile `fr` → resolver returns `fr` and the cookie is now set.
  - Fallback: no cookie, no profile, `Accept-Language: de` (unsupported) → `en`.
  - Validation/error: `setLocaleAction("xx")` rejects (unsupported), no cookie/DB mutation.
  - Cross-device (R2): clearing the cookie but profile=`ro` re-seeds `ro`.
- **Verification:** switching in Settings persists across a hard reload and a simulated new session (cookie cleared) via the profile backstop.

### U3. Message catalog structure + namespacing (EN source of truth)

- **Goal:** Establish the canonical key set, namespaces, and ICU conventions all locales follow (KTD4).
- **Requirements:** R3, R4, R7.
- **Dependencies:** U1.
- **Files:** `messages/en.json` (expand to full namespace skeleton), `src/i18n/config.ts` (namespace list / typing if used), a key-parity check (`scripts/check-i18n-parity.mjs` or a lightweight test) comparing each non-EN catalog's keys to EN.
- **Approach:** Namespaces by surface: `common` (buttons, statuses, generic actions), `nav`, `auth`, `settings`, `dashboard`, `practice`, `mistakes`, `errors`. Establish ICU patterns for the recurring shapes (counts like "{count} notes", inserted exam/part names). Document the "static chrome only" rule (KTD3) at the top of `en.json` via a comment key or in a short `messages/README.md`.
- **Patterns to follow:** keep keys literal and grouped; pluralization examples authored once for translators to mirror.
- **Test scenarios:**
  - Parity: parity check passes when EN/RO/ES/FR have identical key sets; fails (with the offending keys listed) when one drifts.
  - ICU: a count key renders "1 note" / "5 notes" in EN and the correct Romanian forms (e.g. "1 notă" / "5 note" / "20 de note") in RO. `Covers R4.`
- **Verification:** parity check wired into `npm run build` (or a documented `npm run i18n:check`) and green.

### U4. Language switcher + global chrome (nav, settings button, log out)

- **Goal:** A working switcher and the always-visible chrome translated end-to-end as the vertical-slice proof.
- **Requirements:** R1, R5.
- **Dependencies:** U2, U3.
- **Files:** `src/components/ui/LanguageSwitcher.tsx` (new — client; calls `setLocaleAction`; shows native names from config), `src/app/(app)/layout.tsx` (nav labels → `t("nav.*")`), `src/components/ui/NavPill.tsx` (mobile menu aria labels, "Log out"), `src/components/ui/SettingsNavButton.tsx`, `src/components/SettingsForm.tsx` (replace the ~70-item list with `SUPPORTED_LOCALES` native names — R5; or embed the switcher).
- **Approach:** Move `NAV_LINKS` labels from hardcoded strings to keys; since `NavPill` is a client component under `NextIntlClientProvider`, it can call `useTranslations("nav")` directly, OR the server layout passes already-translated labels (prefer the latter to keep `NavPill` content-agnostic — pass `label` already translated). The switcher writes via `setLocaleAction` then the next render flips the whole chrome.
- **Patterns to follow:** existing `NavLink` prop shape in [src/components/ui/NavPill.tsx](src/components/ui/NavPill.tsx); button styles from [src/components/ui/Button.tsx].
- **Test scenarios:**
  - Happy: switch to RO → nav reads "Acasă / Focus / Progres / Exersează / Greșeli" (final RO copy from U10), "Log out" → "Deconectare".
  - Persistence: after switch + reload, nav stays RO.
  - R5: Settings language control shows exactly 4 native-named options.
  - Edge: switching on a deep route (e.g. `/practice/...`) keeps you on the route, re-rendered in the new language.
- **Verification:** end-to-end manual switch on preview flips nav + settings instantly and persists.

### U5. Sweep: auth + settings pages

- **Goal:** Localize the login/signup/reset flows and the full Settings page.
- **Requirements:** R1, R6.
- **Dependencies:** U4.
- **Files:** `src/app/(auth)/login/page.tsx`, `signup/page.tsx`, `reset-password/page.tsx`, `reset-password/update/page.tsx`, `src/app/(auth)/actions.ts` (user-facing error strings → keys), `src/app/(app)/settings/page.tsx`, `src/components/SettingsForm.tsx`, plus the `messages/*` `auth`/`settings` keys.
- **Approach:** Replace static strings with `t()`; server-action error messages become keys resolved at render (return a key, translate in the component) so auth errors localize too.
- **Patterns to follow:** existing form components; `AuthState` shape from [src/app/(auth)/actions.ts].
- **Test scenarios:**
  - Happy: login page fully RO when locale=ro.
  - Error path (R6 boundary): an auth error ("invalid credentials") renders translated; a *server* exception message is not leaked untranslated.
  - Edge: password-reset email copy keys present in all 4 catalogs (parity).
- **Verification:** auth + settings show zero English when locale≠en; parity check green.

### U6. Sweep: dashboard surfaces

- **Goal:** Localize Home, Focus (today), Progress (diagnostics), Plan, Review, Mistakes, and their components.
- **Requirements:** R1, R6.
- **Dependencies:** U4.
- **Files:** `src/app/(app)/dashboard/{page,today,plan,review}/page.tsx`, `dashboard/diagnostics/page.tsx`, `dashboard/mistakes/page.tsx`, plus components in `src/components/diagnostics/*`, `src/components/study/*`, `src/components/dashboard/*` (headers, labels, empty states, stat-card captions) and `src/lib/dashboard/format.ts` label helpers (`partLabel`, `activityLabel`, `trendLabel` → return keys or translate at call site).
- **Approach:** Headers/labels/empty-states → `t()`. **Skill/part NAMES** that are exam terminology (e.g. "Reading Part 5") may stay as-is or get localized labels — decision: localize the *generic* words ("Part", "Reading") via keys, keep exam-proper nouns; do NOT translate any per-attempt content. Numbers/dates via next-intl formatters for locale-correct formatting.
- **Patterns to follow:** the format helpers in [src/lib/dashboard/format.ts](src/lib/dashboard/format.ts).
- **Test scenarios:**
  - Happy: dashboard launchpad + Focus render fully in RO.
  - R6: a completed-paper row's exercise title stays English; the column header is translated.
  - Edge: empty states (no attempts yet) localized.
  - Plurals (R4): "{n} days to exam", "{n} mistakes" read naturally in RO/FR.
- **Verification:** all six dashboard routes English-free when locale≠en (chrome only); parity green.

### U7. Sweep: practice surfaces + exercise chrome

- **Goal:** Localize the practice selector, practice session shell, speaking lab, builder, and the exercise *chrome* (instructions, buttons, status) — never the items themselves.
- **Requirements:** R1, R6 (critical here).
- **Dependencies:** U4.
- **Files:** `src/app/(app)/practice/page.tsx`, `practice/[exam]/[part]/page.tsx`, `practice/{builder,from-text,word-list,mistakes}/page.tsx`, `practice/speaking-{interview,shadow,stress}/page.tsx`, `src/components/PracticeSelectorForm.tsx`, `src/components/PracticeSession.tsx`, `src/components/ReviewRenderer.tsx`, exercise-shell bits in `src/components/exercises/*` (Submit/Retry/"Another like this"/audio-status/"Done speaking"/timer labels), listening player labels in [src/components/exercises/listeningAudio.tsx](src/components/exercises/listeningAudio.tsx).
- **Approach:** Translate buttons, instructions, status pills, audio-status notices. **Hard line:** question stems, options, passages, transcripts, AI explanations, model answers stay English (R6). Where a component currently mixes a static label with content, split them.
- **Patterns to follow:** `ExerciseProps` contract in [src/components/exercises/shared.ts]; audio status component [src/components/exercises/listeningAudio.tsx].
- **Test scenarios:**
  - Happy: practice selector + session controls render RO.
  - R6 (load-bearing): with locale=ro, generate a Reading exercise → all questions/options/passage remain English; only buttons/instructions are RO.
  - R6: listening transcript fallback text stays English content; "Preparing audio…" notice is translated.
  - Edge: speaking lab controls ("Done speaking", "End conversation") localized.
- **Verification:** generate one of each skill at locale=ro; confirm content English + chrome RO; parity green.

### U8. Sweep: shared components, errors, toasts, metadata

- **Goal:** Catch the remaining shared UI — generic buttons, error boundaries, `loading.tsx` copy, `not-found`, toasts/banners, and page `metadata` titles where user-visible.
- **Requirements:** R1, R7.
- **Dependencies:** U4.
- **Files:** `src/components/ui/*` (generic labels), any `error.tsx`/`not-found.tsx`/`loading.tsx` with copy, shared banners (e.g. the writing marker-unavailable banner in [src/components/exercises/WritingFeedbackPanel.tsx](src/components/exercises/WritingFeedbackPanel.tsx)), `common`/`errors` catalog namespaces.
- **Approach:** Sweep for residual literals. A grep pass for user-facing JSX string literals outside `messages/` is the completeness check. `metadata` in server components can read the locale via next-intl's `getTranslations`.
- **Test scenarios:**
  - Happy: a thrown error boundary shows a translated message.
  - R7: a key missing in RO falls back to EN, not a raw key.
  - Completeness: the residual-literal grep returns only intentional exceptions (brand name, content).
- **Verification:** grep sweep clean; app navigated end-to-end at locale=ro shows no stray English chrome.

### U9. Print routes decision (localize or pin to English)

- **Goal:** Decide and apply locale behavior for `src/app/print/*` (worksheet/attempt/test PDF-style routes).
- **Requirements:** R1, R6.
- **Dependencies:** U4.
- **Files:** `src/app/print/attempt/[id]/page.tsx`, `print/worksheet/[exam]/[part]/page.tsx`, `print/test/[sessionId]/page.tsx`.
- **Approach:** Print routes are export artifacts. Decision: localize the **chrome/labels** (headings like "Worksheet", "Answer key") to the active locale for consistency, content stays English (R6). If print routes render outside the provider, pass locale explicitly via the same resolver. (If this proves fiddly, the documented fallback is to pin print output to English and note it — low user impact.)
- **Test scenarios:**
  - Happy: worksheet headings localized at locale=ro; exercise body English.
  - Edge: print route loads with no cookie → English (sane default).
- **Verification:** one print route rendered at locale=ro shows localized headings + English content, or is explicitly pinned to EN with a note.

### U10. Author native-quality RO / ES / FR catalogs + quality gate

- **Goal:** Fill `ro.json`, `es.json`, `fr.json` with accurate, idiomatic translations of the **finalized** EN key set — the deliverable that satisfies R3 ("not google-translated").
- **Requirements:** R3, R4, R5.
- **Dependencies:** U3 and the key set being stable after U5–U9 (author last, against the frozen EN catalog).
- **Files:** `messages/ro.json`, `messages/es.json`, `messages/fr.json`; trim/confirm the Settings list to native names (`config.ts`).
- **Approach:** **Romanian** authored/owned by the user (native). **Spanish/French**: produce a first pass, then a **mandatory native-quality review** — either a native speaker or a careful, context-aware LLM pass *reviewed against register and the actual on-screen context*, explicitly NOT raw bulk machine translation. Each catalog must respect ICU plural forms (RO has `one/few/other`; FR `one/other` with elision concerns). Keep terminology consistent (a glossary for recurring terms: "Practice", "Mistakes", "Band", "Focus").
- **Execution note:** author against the frozen EN catalog; run the U3 parity check after each language so missing/extra keys surface immediately.
- **Test scenarios:**
  - Parity (R3/R7): all three catalogs match EN keys exactly (parity check green).
  - R4: spot-check plural keys render the correct forms per language (RO 1/2-19/20+; FR singular/plural).
  - R5: Settings shows "English / Română / Español / Français".
  - Quality (manual, R3): a reviewer confirms nav + 3 representative screens read naturally per language (no calque, correct register).
- **Verification:** parity green for all locales; manual native-quality sign-off on nav + settings + one dashboard + one practice screen per language.

---

## Scope Boundaries

**In scope:** translation engine (next-intl, cookie mode), locale resolution + persistence, language switcher, full static-chrome string sweep across all non-print app routes + components, EN/RO/ES/FR native-quality catalogs, print-route locale decision.

**Out of scope (product identity):** translating exercise content, AI feedback, transcripts, model answers, or any generated text — these are the English-learning product and stay English (R6). The separate *native-language explanations* feature already covers L1 for learning content.

### Deferred to Follow-Up Work
- Additional languages beyond EN/RO/ES/FR (the catalog structure makes each a drop-in file + review).
- Locale-prefixed URLs / SEO hreflang (only needed if marketing pages must be crawlable per language).
- Machine-translation pipeline or translation-management (TMS) integration for scaling languages.
- Right-to-left (RTL) layout support (only if Arabic/Hebrew are ever added).
- Per-user date/number formatting preferences beyond locale defaults.

---

## Risks & Mitigations

- **R-A — Translation quality ("doesn't sound google-translated") is the hardest requirement, not the code.** For whole-app × 4 languages this is real human effort. *Mitigation:* freeze the EN key set before authoring (U10 last), user owns RO natively, ES/FR get a mandatory review pass (no raw MT), glossary for consistency. **This is the dominant risk — the engine is routine; the words are the work.**
- **R-B — String-sweep completeness:** missing a literal leaves stray English. *Mitigation:* residual-literal grep as the U8 completeness gate; parity check catches catalog drift.
- **R-C — Content leakage (R6 violation):** accidentally wrapping exercise/AI text in `t()`. *Mitigation:* literal-keys-only convention; U7 test explicitly asserts generated content stays English.
- **R-D — Cookie/SSR mismatch flash:** wrong-language flash if client and server disagree. *Mitigation:* server-resolved locale in `getRequestConfig`; provider seeded server-side; no client-only locale state.
- **R-E — next-intl cookie-mode integration friction.** *Mitigation:* KTD1 fallback to a hand-rolled dictionary; U3's catalog JSON is library-agnostic so the sweep is not lost on a swap.
- **R-F — Maintenance tax:** every new UI string now needs 4 translations. *Mitigation:* EN fallback (R7) means an un-translated key never breaks the UI; parity check flags gaps without blocking.

---

## Test / Verification Strategy

- **Automated:** key-parity check across all catalogs (U3), wired into build; ICU plural unit checks for RO/FR; an `en.json` parse smoke test.
- **Manual (preview, per the project's push-to-preview flow):** switch to each locale and verify (a) chrome localizes, (b) content stays English (R6), (c) choice persists across reload + simulated new session, (d) `<html lang>` correct.
- **Completeness:** residual user-facing-literal grep returns only the allowlist (brand, content).

---

## Dependencies / Prerequisites

- `next-intl` (new dependency).
- No new env vars, no migration (`profiles.ui_language` already exists from Phase 0b migration 0017; cookie is client-side).
- No Vercel/Supabase config change.

---

## Sources & Research

- Codebase state verified inline: no `next-intl`/`[locale]`/locale negotiation anywhere; nav hardcoded in [src/app/(app)/layout.tsx](src/app/(app)/layout.tsx); `ui_language` written by [src/actions/profile.ts](src/actions/profile.ts) and read only back into [src/app/(app)/settings/page.tsx](src/app/(app)/settings/page.tsx); language lists in [src/lib/profile/types.ts](src/lib/profile/types.ts).
- Roadmap origin: [docs/roadmap.md](docs/roadmap.md#L78) Phase 1 item 5 ("native-language UI"), built only as explanations to date.
- External: next-intl "App Router setup without i18n routing" (cookie-based locale) — verify current API against the installed version at implementation time.
