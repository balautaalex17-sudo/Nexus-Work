---
title: "feat: Full CEFR ladder for Spanish (DELE) and French (DELF/DALF)"
type: feat
status: completed
date: 2026-06-23
---

# feat: Full CEFR ladder for Spanish DELE and French DELF/DALF

## Summary

Spanish and French currently exist only at **B1 and B2**. This plan adds the **full CEFR ladder** as 8 new exam codes — Spanish **DELE A1/A2/C1/C2** and French **DELF A1/A2 + DALF C1/C2** — so a learner can practice either language at any level from beginner to mastery, on the same engine, at level-appropriate difficulty.

Each new level is a **new exam code that reuses the existing `dele_*`/`delf_*` task slugs and the writing path at calibrated difficulty** — no new task types, no new scoring scale, no new audio, no new renderers. The work is the same compiler-guided `Record<Exam>` sweep already done 8 times (IELTS×2, DELE×2, DELF×2, TOEFL), plus per-level difficulty content (calibration prose + writing specs) and **per-level gold exemplars** (the chosen authenticity depth).

The whole change rides on proven seams: the exam registry, the `LANGUAGE_PROFILES` axis (already es/fr-aware), the CEFR readiness/scale path, es-ES/fr-FR Azure voices, and the IELTS exam-keyed exemplar pattern.

---

## Problem Frame

The platform models an exam as an `Exam` enum code. Every per-exam fact — scale, target level, writing specs, difficulty calibration, readiness weights, explanation level — is a `Record<Exam>` table or an `exam`-keyed switch. A CEFR **level** is therefore a **distinct exam code** (this is why Cambridge ships KET/PET/FCE/CAE/CPE as five codes, not one code with a level parameter).

Spanish and French shipped with only B1 and B2 codes. Learners below B1 (most of the market entering a language) and above B2 (university/professional certification) cannot practice their level. Adding the missing levels is mechanically well-understood but touches the type spine (the enum) and a live DB constraint, so it needs a plan to keep the sweep complete and the migration safe.

**Why now:** with Phase 6 (exam/language expansion) complete, the infrastructure that makes this cheap already exists — the `LANGUAGE_PROFILES` content-language axis, locale-parameterized speech, the CEFR scale, and the exam-keyed exemplar precedent. No new primitives are required.

---

## Requirements

- **R1** — A learner can select and practice **DELE A1, A2, C1, C2** across every skill DELE currently supports (reading: matching/gapped/cloze; listening: mcq/matching; speaking: monólogo/photo; writing: carta + ensayo), at that level's difficulty.
- **R2** — A learner can select and practice **DELF A1, A2** and **DALF C1, C2** across every skill French currently supports (reading: mcq/matching; listening: mcq/matching; speaking: monologue/interaction; writing: courrier + essai).
- **R3** — Each new level **generates content at its CEFR difficulty**, driven by per-level calibration prose **and a level-specific gold exemplar** for the far levels — not B-level content relabeled.
- **R4** — Attempts at the new levels **persist to `history` and surface in diagnostics/readiness** on the CEFR scale, identically to B1/B2 (no new diagnostics code).
- **R5** — **No regression** to the 7 existing exams: English generation byte-identical; DELE/DELF **B1/B2 generation unchanged** (the exemplar refactor is behavior-preserving via fallback).
- **R6** — The 8 new codes are admitted by the **live** `history_exam_check` **and** `profiles_target_exam_check` constraints **before any attempt persists** (no IELTS-class grade-then-fail-INSERT).

---

## Key Technical Decisions

**KTD1 — A new level is a new exam code that reuses the existing task slugs at calibrated difficulty.** No new `dele_*`/`delf_*` slugs, no new components, no `part_check` migration. The task FORMAT is level-invariant (a `dele_reading_gapped` is the same task shape at every level); DIFFICULTY comes entirely from the per-level `calibration()` prose and the per-level exemplar. This is exactly the KET/PET model already in the app (a single format at calibrated CEFR difficulty). Each new code reuses the B1/B2 `supportedParts` list verbatim.

**KTD2 — French C1/C2 are DALF codes.** Exam codes: `DELF_A1`, `DELF_A2` (the DELF diploma) and `DALF_C1`, `DALF_C2` (the DALF advanced diploma — same institution, France Éducation international). All four group under the existing `"delf"` selector family so French sits in one tab; the `familyDelf` i18n label is edited to **"DELF / DALF"** in all four locales (editing existing keys keeps i18n parity intact — no new keys). Display titles (`"DELF A1"`, `"DALF C1"`) are untranslated proper nouns. Spanish stays one DELE family (`"dele"`) for all six levels.

**KTD3 — Level-aware exemplars via the IELTS precedent.** `ieltsWritingExemplarBlock(exam, part)` already keys exemplars by `${exam}_${part}`. Convert the 8 DELE/DELF exemplar modules (`{dele,delf}{Reading,Listening,Speaking,Writing}Exemplars.ts`) from part-keyed (`Partial<Record<PartId, string>>` + `block(part)`) to **`${exam}_${part}`-keyed with a part-level fallback** (`block(exam, part)` → try `${exam}_${part}`, else the shared default). The existing B-level entries become the fallback, so **B1/B2 behavior is byte-identical** (R5). Then author level-specific entries for the far levels. `buildPrompt`'s 8 DELE/DELF exemplar call sites pass `exam`.

**KTD4 — One migration per language, applied + verified live.** Each language phase adds one migration widening **both** `history_exam_check` and `profiles_target_exam_check` for that language's 4 codes (no `part_check` change — slugs are reused). Apply live via Supabase MCP during execution and **verify with `pg_get_constraintdef` before relying on the codes** — this is the documented IELTS/DELF-class guard (the committed `.sql` drifts from the timestamp-versioned live constraints; the live constraint is the source of truth, and a missing code means grade-then-fail-INSERT after a paid AI call). Read the live constraint with `execute_sql` on `pg_constraint` before writing the migration.

**KTD5 — `tsc` is the completeness checker for the Record/switch surface, but NOT for the inferred-return switches.** Widening `EXAM_CODES` turns `tsc` red at every `Record<Exam>` (`EXAM_REGISTRY`, `SKILL_WEIGHTS`, `PAPER_TIME_MIN`, `WRITING_*` maps) and every exhaustive `switch (exam)` with an explicit return type (`levelConfig`). It does **NOT** flag the inferred-return switches `calibration()`, `keyWordLimit()`, `readingWordTarget()` in `prompts.ts` — a missing case silently injects the literal `"undefined"` into the generation prompt. These must be added by hand and confirmed by grep + a generation probe (the documented trap from every prior exam build). `roleFor()` is language-driven (`LANGUAGE_PROFILES`), so it needs **no** per-code change.

**KTD6 — A1/A2 authenticity is "level-calibrated content within the unified task set," not the real A1/A2 paper layout.** Some `dele_*`/`delf_*` task types (e.g. `dele_reading_gapped`, the interaction speaking task) sit above the real A1/A2 exam's simpler task structures. The new levels keep the same `supportedParts` and calibrate the CONTENT to A1/A2 difficulty (vocabulary, grammar, length) within those task shapes; the per-level exemplar anchors the model to level-appropriate content. This is the same documented tradeoff as KET/PET (synthetic-but-correct-difficulty in a unified format). Stated as a scope boundary, not hidden.

---

## Scope Boundaries

**In scope:** 8 new exam codes (Spanish A1/A2/C1/C2, French A1/A2/C1/C2); per-level difficulty calibration + writing specs; per-level gold exemplars for the far levels; two migrations; the `familyDelf` label edit. Reuses all existing slugs, scale, voices, renderers, graders, diagnostics.

**Out of scope (non-goals):**
- Real per-level exam paper layouts / task structures — the unified `dele_*`/`delf_*` format is kept at calibrated difficulty (KTD6).
- New task slugs, new exercise types, new components, new scoring scale, new audio locales.
- Timed mocks for the new levels — DELE/DELF are already excluded from mocks by the existing `examScale !== "cefr" || examLanguage !== "en"` guard; the new codes inherit that exclusion automatically.
- New languages, teacher mode, placement-test changes (placement is exam-agnostic and already sets a CEFR level).

### Deferred to Follow-Up Work
- **SIELE** (the other Spanish certification) — a separate exam family, not a level.
- **The DALF C1/C2 "synthèse de documents"** — the genuinely distinct DALF writing task (synthesize multiple source texts). For now DALF C1/C2 writing reuses the essay (`essai`) at C-level difficulty; a dedicated synthesis task is a future slug-level slice (the integrated-task pattern from TOEFL is the precedent).
- **Per-level exemplars for B1/B2** — B1/B2 keep their current exemplars (already authored); only the new far levels get new exemplars in this plan.

---

## Implementation Units

Two phases, each independently shippable (one language live before the other starts). U1 is a shared, behavior-preserving refactor that both phases build on.

### U1. Make DELE/DELF exemplar lookup exam-aware (shared, behavior-preserving)

**Goal:** Enable per-level exemplars for both languages by keying the DELE/DELF exemplar modules on `${exam}_${part}` with a part-level fallback, without changing any current output.

**Requirements:** R3 (enabler), R5 (must be byte-identical for B1/B2).

**Dependencies:** none.

**Files:**
- `src/lib/reading/deleReadingExemplars.ts`, `src/lib/listening/deleListeningExemplars.ts`, `src/lib/speaking/deleSpeakingExemplars.ts`, `src/lib/writing/deleWritingExemplars.ts`
- `src/lib/reading/delfReadingExemplars.ts`, `src/lib/listening/delfListeningExemplars.ts`, `src/lib/speaking/delfSpeakingExemplars.ts`, `src/lib/writing/delfWritingExemplars.ts`
- `src/lib/gemini/prompts.ts` (the 8 DELE/DELF exemplar call sites, ~lines 789–819)

**Approach:** Mirror `src/lib/writing/ieltsExemplars.ts` exactly. Each module: change the map to `Record<string, string>` keyed by `${exam}_${part}` (re-key the existing entries under a neutral default key, e.g. keep a `part`-keyed default object) and change `block(part)` → `block(exam, part)` that returns `EXEMPLARS[\`${exam}_${part}\`] ?? DEFAULT_BY_PART[part] ?? ""`. The existing B-level content becomes `DEFAULT_BY_PART`, so any level with no specific entry (including B1/B2) gets the current exemplar — identical output. Update the 8 `buildPrompt` call sites to pass `exam`.

**Patterns to follow:** `src/lib/writing/ieltsExemplars.ts` (`IELTS_WRITING_EXEMPLARS: Record<string, string>`, `ieltsWritingExemplarBlock(exam, part)`).

**Test scenarios (no test runner — characterization + probe):**
- `npx tsc --noEmit` green after the signature change (all 8 call sites updated).
- Characterization: for `DELE_B1`/`DELF_B1` and each affected part, the assembled prompt's exemplar block is **identical** before/after — confirm by a throwaway probe printing `block(exam, part)` for a B1 part and diffing against the pre-refactor string (fallback must return the old content verbatim).
- Grep confirms no remaining `deleReadingExemplarBlock(part)` (single-arg) call site.

**Verification:** `tsc` green; a B1 exemplar block round-trips identically (R5); the lookup accepts `${exam}_${part}` keys ready for U3/U5.

---

### U2. Spanish DELE A1/A2/C1/C2 — codes, registry, content sweep, migration

**Goal:** Add the four Spanish levels as selectable, persistable exam codes generating at their CEFR difficulty.

**Requirements:** R1, R3 (calibration half), R4, R6.

**Dependencies:** U1 (exemplar lookup ready for U3).

**Files:**
- `src/lib/exercises/types.ts` — `EXAM_CODES` += `DELE_A1`, `DELE_A2`, `DELE_C1`, `DELE_C2`.
- `src/lib/exams/registry.ts` — four `EXAM_REGISTRY` entries (copy `DELE_B2`'s shape; change `targetDescriptor` to the CEFR letter and `display.title`/`subtitle`; `scale:"cefr"`, `language:"es"`, `voiceLocale:"es-ES"`, `family:"dele"`, `blurbKey:"dele"`, same `supportedParts`).
- `src/lib/gemini/prompts.ts` — `calibration()` (per-level Spanish prose: A1/A2 simpler vocab+grammar, C1/C2 richer range+register), `keyWordLimit()` (add the 4 codes to the existing DELE `"2-5"` case group), `readingWordTarget()` (A1≈200, A2≈300, C1≈600, C2≈700).
- `src/lib/exercises/writing.ts` — `WRITING_PART1_GENRE_BY_LEVEL` (`"letter"`), `WRITING_PART2_GENRES_BY_LEVEL` (`["essay"]`), `WRITING_WORD_RANGE` (level-scaled: A1≈25–40, A2≈40–60, C1≈180–220, C2≈220–260 per task — see real DELE bands), `WRITING_EXAM_SPECS` (Spanish `taskContext`/`promptInstruction` per level — the content bulk), `WRITING_LEVEL_RUBRIC` (per-level anchor prose, mirroring the B1/B2 entries).
- `src/lib/diagnostics/readiness.ts` — `SKILL_WEIGHTS` += 4 (`EQUAL_WEIGHTS`).
- `src/lib/exercises/aiExplain.ts` — `levelConfig` switch += 4 cases (`A1`/`A2`: short `maxWords`, `simple:true`; `C1`/`C2`: longer, `simple:false`).
- `src/lib/mock/timing.ts` — `PAPER_TIME_MIN` += 4 (placeholder values; excluded from mocks).
- `supabase/migrations/00NN_widen_checks_dele_levels.sql` (new) — widen `history_exam_check` + `profiles_target_exam_check` for the 4 DELE codes.

**Approach:** Widen the enum first; `tsc` goes red at every `Record<Exam>` and the `levelConfig` switch — fill each (the compiler is the checklist, KTD5). Then add the three inferred-return switch cases by hand (`calibration`/`keyWordLimit`/`readingWordTarget`) and grep to confirm none were missed. Read the live `exam_check`/`target_exam_check` defs via `execute_sql` before writing the migration; apply via Supabase MCP `apply_migration`; verify with `pg_get_constraintdef` (KTD4).

**Patterns to follow:** the `DELE_B1`/`DELE_B2` entries in every file above; `supabase/migrations/0022`/`0024` (DELE exam/part-check widens); the DELE U2 build lesson in `.claude/CLAUDE.md`.

**Test scenarios (no test runner):**
- `npx tsc --noEmit` green (all `Record<Exam>` + `levelConfig` filled).
- Grep: every `switch (exam)` in `prompts.ts` has the 4 new cases (no inferred `undefined`).
- `pg_get_constraintdef` shows all 4 DELE codes in both `history_exam_check` and `profiles_target_exam_check`.
- Throwaway generation probe: generate one `DELE_A1` reading item and one `DELE_C2` writing task; confirm the A1 content is visibly simpler than C2 (vocabulary/length) and both parse through `exerciseSchema` + `validatePartShape`.
- `npm run build` green; `npm run i18n:check` parity unchanged (no new keys).

**Verification:** DELE A1/A2/C1/C2 appear in the practice selector under the DELE family; a generated item at each level persists to `history` and shows on diagnostics on the CEFR scale; the live constraints admit all 4 codes.

---

### U3. Spanish per-level gold exemplars + authenticity verification

**Goal:** Author level-specific gold exemplars for the far Spanish levels so generation anchors on A1/A2/C1/C2-appropriate content, not the B-level fallback.

**Requirements:** R3 (exemplar half).

**Dependencies:** U1 (lookup), U2 (codes exist).

**Files:**
- `src/lib/reading/deleReadingExemplars.ts`, `src/lib/listening/deleListeningExemplars.ts`, `src/lib/speaking/deleSpeakingExemplars.ts`, `src/lib/writing/deleWritingExemplars.ts` — add `${exam}_${part}` entries for `DELE_A1`/`DELE_A2`/`DELE_C1`/`DELE_C2` for the parts where the level gap from B is material.
- `src/lib/exercises/aiCheck.ts` — confirm the DELE reading key-check (already language-aware) covers the new codes (it routes by `examLanguage`, so no change expected — verify).

**Approach:** Author one format-clean, copyright-safe Spanish exemplar per (level, part) pair for the far levels, showing **level-appropriate content** in the same task FORMAT (the model copies format, writes a new item). Prioritize the parts most sensitive to level: reading (vocabulary/syntax), writing (register/length), speaking (prompt complexity). B1/B2 keep their existing exemplars via the U1 fallback (deferred per Scope Boundaries).

**Patterns to follow:** the existing `DELE_*_EXEMPLARS` entries (format + the "copy FORMAT, new topic" framing); the bake-off `gold_exemplars.py` `f"{exam.lower()}_{part}"` keying convention.

**Test scenarios (no test runner):**
- `tsc` green; lookup returns the new level entry for `DELE_A1_dele_reading_matching` etc., and still falls back for B1/B2.
- Probe: regenerate a `DELE_A1` item with the level exemplar present and confirm the output tracks the exemplar's difficulty (shorter, simpler) vs the same gen before the exemplar.
- Spanish key-check still fires for the new codes (DELE reading `collectKeyCheckItems` path).

**Verification:** Each far Spanish level injects its own exemplar; generated content at A1 vs C2 is visibly level-distinct; `npm run build` + `i18n:check` green.

---

### U4. French DELF A1/A2 + DALF C1/C2 — codes, registry, content sweep, migration, family label

**Goal:** Add the four French levels (DELF A1/A2, DALF C1/C2) as selectable, persistable exam codes generating at their CEFR difficulty.

**Requirements:** R2, R3 (calibration half), R4, R6.

**Dependencies:** U1. (Independent of U2/U3 — can ship after Spanish or in parallel.)

**Files:** mirror U2 for French —
- `src/lib/exercises/types.ts` — `EXAM_CODES` += `DELF_A1`, `DELF_A2`, `DALF_C1`, `DALF_C2`.
- `src/lib/exams/registry.ts` — four entries (copy `DELF_B2`; `language:"fr"`, `voiceLocale:"fr-FR"`, `family:"delf"`, `blurbKey:"delf"`; titles `"DELF A1"`/`"DALF C1"` etc.).
- `src/lib/gemini/prompts.ts` — `calibration()` (per-level French prose), `keyWordLimit()` (add to the DELF `"2-5"` group), `readingWordTarget()` (A1≈200…C2≈700).
- `src/lib/exercises/writing.ts` — the five writing maps, French specs per level (DALF C1/C2 `essai` at C-level; word ranges per real DELF/DALF bands).
- `src/lib/diagnostics/readiness.ts`, `src/lib/exercises/aiExplain.ts`, `src/lib/mock/timing.ts` — the 4 entries each.
- `messages/{en,es,fr,ro}/practice.json` — edit the existing `familyDelf` label to **"DELF / DALF"** (no new keys; parity preserved).
- `supabase/migrations/00NN_widen_checks_delf_dalf_levels.sql` (new) — widen `history_exam_check` + `profiles_target_exam_check` for the 4 French codes.

**Approach:** Identical sweep to U2 (enum-first, `tsc`-guided, the 3 inferred-return switches by hand). Confirm the four codes group under `family:"delf"` and the relabeled tab reads "DELF / DALF". Live-apply + `pg_get_constraintdef`-verify the migration (KTD4).

**Patterns to follow:** U2; the `DELF_B1`/`DELF_B2` entries; `supabase/migrations/0023`/`0025`/`0026` (DELF widens).

**Test scenarios (no test runner):**
- `tsc` green; grep confirms the 4 cases in each `prompts.ts` switch.
- `pg_get_constraintdef` shows all 4 French codes in both constraints.
- `i18n:check` parity holds after the `familyDelf` edit (key count unchanged).
- Probe: generate `DELF_A1` reading + `DALF_C2` writing; confirm level-distinct difficulty and clean parse.
- `npm run build` green; selector shows DELF A1/A2 + DALF C1/C2 under one "DELF / DALF" tab.

**Verification:** All four French levels selectable, generating, persisting, and surfacing on diagnostics; live constraints admit all 4 codes; the French tab reads "DELF / DALF".

---

### U5. French per-level gold exemplars + authenticity verification

**Goal:** Author level-specific gold exemplars for the far French levels (DELF A1/A2, DALF C1/C2).

**Requirements:** R3 (exemplar half).

**Dependencies:** U1, U4.

**Files:**
- `src/lib/reading/delfReadingExemplars.ts`, `src/lib/listening/delfListeningExemplars.ts`, `src/lib/speaking/delfSpeakingExemplars.ts`, `src/lib/writing/delfWritingExemplars.ts` — `${exam}_${part}` entries for the four French codes for the level-sensitive parts.
- `src/lib/exercises/aiCheck.ts` — verify the French reading key-check covers the new codes (language-routed; no change expected).

**Approach:** Mirror U3 for French — format-clean French exemplars showing level-appropriate content per (level, part). DALF C1/C2 exemplars emphasize the richer register/argumentation expected at C-level.

**Patterns to follow:** U3; the existing `DELF_*_EXEMPLARS` entries.

**Test scenarios (no test runner):**
- `tsc` green; lookup returns the new French level entries and still falls back for B1/B2.
- Probe: a `DALF_C2` writing generation tracks the C2 exemplar's register/length.
- French key-check fires for the new codes.

**Verification:** Each far French level injects its own exemplar; A1 vs C2 content is level-distinct; `npm run build` + `i18n:check` green.

---

## Risks & Mitigations

- **Live constraint drift (the recurring ship-breaker).** A new code missing from the live `exam_check`/`target_exam_check` grades the answer (a paid AI call) then fails the INSERT with a generic banner — invisible to `tsc`/`build`. **Mitigation:** KTD4 — read the live def first, apply via MCP, verify with `pg_get_constraintdef` before relying on the codes. Two migrations (one per language) so each language is verified independently.
- **Inferred-return switch gaps inject `"undefined"` into prompts.** `calibration`/`keyWordLimit`/`readingWordTarget` are not `tsc`-flagged. **Mitigation:** KTD5 — add by hand, grep to confirm, and a generation probe catches a literal `"undefined"` in output.
- **A1/A2 task authenticity.** The unified task set is above the real A1/A2 paper structure (KTD6). **Mitigation:** documented as a scope boundary; per-level calibration + exemplars keep the CONTENT level-appropriate within the task shape (the accepted KET/PET tradeoff). Not a correctness risk.
- **Exemplar refactor regressing B1/B2.** **Mitigation:** U1 is behavior-preserving by construction (existing entries become the fallback); the characterization probe diffs a B1 block before/after.
- **es-ES/fr-FR audio at new levels.** No new risk — voices are locale-keyed, not level-keyed; the new codes reuse the existing pools. (Runtime audio remains the documented graceful-degrade-to-transcript path.)

---

## Verification (whole plan)

- `npx tsc --noEmit`, `npm run build`, and `npm run i18n:check` green after each unit.
- `pg_get_constraintdef` confirms all 8 codes in both `history_exam_check` and `profiles_target_exam_check`.
- Generation probes show level-distinct difficulty at A1 vs C2 for both languages.
- The practice selector shows DELE A1–C2 (one DELE family) and DELF A1/A2 + DALF C1/C2 (one "DELF / DALF" family); an attempt at each new level persists and appears on diagnostics on the CEFR scale.
- B1/B2 generation for both languages is unchanged (R5).

**Execution posture:** inline (no subagents — env rule + full context); commit per unit; `tsc` green after each; `build` + `i18n:check` green before each push; apply + verify each migration live before the unit that persists. Phase A (U1–U3) and Phase B (U4–U5) are independently shippable.
