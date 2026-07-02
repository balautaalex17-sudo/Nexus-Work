---
title: "fix: Contextual word-by-word translations in the Learn reader"
type: fix
status: active
date: 2026-07-02
origin: direct request (no upstream brainstorm)
branch: feat/committed-study-plan
---

# fix: Contextual word-by-word translations in the Learn reader

## Summary

Make every tap-to-gloss lookup in the Learn reader — including prepositions, articles, and other function words — return a genuine contextual translation instead of a generic grammatical-role label ("preposition", "definite article"), and make the tap affordance visibly consistent across every word, since the click handler already covers every word regardless of what's styled.

## Problem Frame

Tapping "how" (or "the", "of", "that"...) in a Learn article currently shows a generic grammatical-role label instead of a translation, because `src/lib/teaching/translate.ts`'s function-word instruction deliberately tells the model to substitute a role label when a "real" translation feels unavailable. That instruction was a reasonable original design ("never leave a gloss blank"), but it produces the wrong output for the app's core promise — every word should teach the learner something about the actual English, not a grammar term.

Separately, the user perceived that only some words are clickable. Direct code reading (`src/components/learn/reader/GlossedText.tsx`, `src/lib/teaching/words.ts`) confirms every word token already renders as a real `<button onClick>`, including stopwords — there's no missing handler. The visible gap is that `.reader-word--plain` (the resting-state tap cue in `src/app/globals.css`) is a very low-alpha dotted underline, applied uniformly to every unsaved word but easy to miss, especially against the app's cream background. It also has no known-status branch: a word with `status === "known"` falls through GlossedText's className chain to no visual treatment at all.

## Requirements

- R1. Tapping any function word (preposition, article, conjunction, pronoun, auxiliary/be-verb) shows a real contextual translation/meaning in the learner's language, not a generic grammatical-role label.
- R2. This holds consistently whether the word was pre-glossed in the initial batch load or looked up on demand via the second-tap fuller entry.
- R3. Every word in the reader visibly reads as tappable, not just content words — matching what the click handler already does.
- R4. The Personal Language Graph's vocabulary-harvesting signal (which words count as "worth learning" for the SRS/word graph) is unaffected — only what's shown/glossed for display changes.

## Key Technical Decisions

- **KTD1 — Always attempt a real contextual translation; drop the "give a grammatical role" instruction. Guard against confidently-wrong output for true zero-content words.** Confirmed direction: the function-word fallback in both `translateWords` (batch) and `translateWordEntry` (second-tap) should ask for the natural target-language word/particle playing the same role in that exact sentence. The failure mode to guard against isn't only under-compliance (the model reverting to a role label) but over-compliance — a genuinely closed-class word with no crossable meaning (bare "the", infinitive "to", the dummy "it" in "it is raining") gets a confidently-invented, linguistically wrong gloss, which teaches the learner a falsehood rather than an honest "no direct translation" signal. Keep a narrow, last-resort instruction for that true-zero-content case, favoring the closest natural phrase — and where even that doesn't exist, an honest low-confidence marker over a fabricated one.
- **KTD2 — Widen the pre-gloss word set via a NEW extraction helper, not by touching `extractWords`.** `extractWords`/`STOPWORDS` in `src/lib/teaching/words.ts` is also the input to Personal Language Graph harvesting (`src/lib/teaching/graph/harvest.ts`) — a deliberately narrower "words worth learning" signal that must keep excluding function words. Add a second, stopword-inclusive extraction function (same tokenize/dedup rules, no `STOPWORDS` filter) used only by the pre-gloss batch in `glossArticleAction`.
- **KTD3 — Split the shared word-count cap; size the new one from real measurement, not a guess.** `MAX_GLOSS_WORDS` in `src/actions/teaching.ts` is currently ONE constant reused by both `glossArticleAction`'s pre-gloss slice and `harvestArticleAction`'s Personal Language Graph harvest slice — raising it for the wider pre-gloss word set would silently raise the harvest cap too, violating R4. Split it into two independent constants: the existing harvest-side cap stays untouched, and a new pre-gloss-side cap is sized from an actual measurement of a real leveled article's unique word count with function words included (e.g. via a throwaway probe), not a qualitative "moderately." The 40-word chunked, bounded-concurrency batching already in `translateWords` (introduced this session to fix a truncation bug) absorbs the larger word set without further changes.
- **KTD4 — Confirmed direction: strengthen the tap cue, and fix the missing "known" style found while grounding this plan.** Bump `.reader-word--plain`'s contrast so the affordance is legible on every word. Add a distinct style branch for `status === "known"` in `GlossedText.tsx`'s className chain (currently the only status value with no visual treatment) — small, same block of code, not a separate scope expansion. The known-word color must be genuinely distinguishable from the existing moss-green (`#5D7052`) family already claimed by the "learning" border and the open-bubble highlight tint, not another shade of the same hue.

## Scope Boundaries

### In scope
- Prompt/instruction wording in `src/lib/teaching/translate.ts` (`translateWords`, `translateWordEntry`).
- The word set selected for the pre-gloss batch (`glossArticleAction` in `src/actions/teaching.ts`) and its size cap, split from the harvest-side cap (KTD3).
- Tap-affordance styling for unsaved and known-status words (`GlossedText.tsx`, `globals.css`).

### Out of scope
- Personal Language Graph harvesting (`harvest.ts`, `lemmatize.ts`) and its `STOPWORDS`-based filtering — stays exactly as-is.
- Save/SRS status semantics, `WordBubble` layout or copy, the second-tap "More" entry's shape.
- Any broader reader redesign, or an accessibility/contrast audit beyond this one tap cue.

### Deferred to Follow-Up Work
- None identified beyond what's captured under Risks below.

## Implementation Units

### U1. Always-contextual translation prompts

**Goal:** Function words get a genuine contextual translation, never a grammatical-role label.
**Requirements:** R1, R2
**Dependencies:** none
**Files:** `src/lib/teaching/translate.ts`
**Approach:** Rework the function-word instruction in both `translateWords` (the batch `funcRule`) and `translateWordEntry` (the second-tap inline instruction) so the model is told to always give the natural target-language word or particle playing the same role in that exact sentence, dropping the "give a grammatical role instead" line. Keep a narrow, explicitly-worded fallback only for the rare truly-crossable-nothing case, favoring the closest natural phrase over a bare label.
**Patterns to follow:** The existing batched-`chatJson`/`chatCompletion` + timeout + graceful-degrade shape already in this file, including this session's chunked `translateWords` and the `translateWordEntry` single-word call — no structural change, just instruction wording.
**Test scenarios:**
- Probe `translateWords` with a mixed word list (content + function words: "how", "the", "of", "because", "who") into 2-3 target languages (e.g. Romanian, Spanish) and confirm every function word returns a real word/phrase, never a bare grammar-role string.
- Probe `translateWordEntry` with the same function words in a realistic sentence and confirm the same-language branch (learner's L1 is English) still gives a short definition rather than a role label.
- Probe true zero-content function words specifically (bare "the", infinitive "to", the dummy "it" in "it is raining") and check the output is genuinely accurate for that language pair, not merely non-blank — a plausible-sounding but wrong invented gloss is a real risk when the fallback rule is loosened (KTD1).
- Spot-check a genuinely idiom-only or particle-only case and confirm it still returns something usable rather than an empty gloss.
**Verification:** Live-tap several function words in the reader on a leveled article and read the shown gloss.

### U2. Pre-gloss function words too

**Goal:** A first tap on a function word is already pre-glossed (instant), not dependent solely on the on-demand fallback.
**Requirements:** R1, R4
**Dependencies:** U1 (so the newly-included words benefit from the improved prompt)
**Files:** `src/lib/teaching/words.ts` (new extraction helper alongside the existing stopword-filtered `extractWords`), `src/actions/teaching.ts` (`glossArticleAction`'s word selection and the new split word-count cap — see KTD3)
**Approach:** Add a second, stopword-inclusive word-extraction function in `words.ts` — same tokenization/dedup rules as `extractWords`, minus the `STOPWORDS` filter — and use it in place of `extractWords` for the batch pre-gloss word list in `glossArticleAction`. Leave `extractWords`/`STOPWORDS` itself untouched (KTD2). Per KTD3, split `MAX_GLOSS_WORDS` into a harvest-side cap (unchanged) and a new pre-gloss-side cap, sized from measuring a real leveled article's unique word count once function words are included — not a guessed increase. `extractWords(...).slice(...)` truncates in first-seen document order, so interleaving function words into that same ordered list can push content words that used to fit inside the old cap past the new cutoff; size and verify against that specifically, not just "does the cap cover more words."
**Patterns to follow:** `extractWords`'s own tokenize/dedup shape in `words.ts`; the chunked `runWithConcurrency` call already in `translateWords`.
**Test scenarios:**
- Open a real article and confirm the pre-gloss response includes common function words like "the"/"of"/"how", not just content words.
- Confirm a word beyond the (raised) cap still resolves correctly via the existing second-tap fallback.
- Open a long/dense real article and confirm later-appearing content words are still present in the pre-gloss map, not silently pushed past the cutoff by function words that now occupy earlier slots in the same ordered list.
- Confirm the Personal Language Graph harvest for the same article still excludes function words and its word count is unchanged from before this unit — the harvest-side cap must not have moved.
**Verification:** Tap a function word immediately after an article loads and confirm the gloss appears without a visible loading state, matching how content words already behave.

### U3. Visible tap affordance for every word

**Goal:** Every word — not just content words — visibly reads as tappable; known-status words get their own cue instead of none.
**Requirements:** R3
**Dependencies:** none
**Files:** `src/app/globals.css` (`.reader-word--plain`), `src/components/learn/reader/GlossedText.tsx` (className branches)
**Approach:** Increase the contrast/visibility of the existing `.reader-word--plain` cue against the app's cream background — it's already applied uniformly to every unsaved word, so the fix is contrast, not differential logic. Add a distinct, subtle style for `status === "known"` words in `GlossedText`'s className chain, which currently falls through to no visual treatment; per KTD4, pick a color genuinely distinct from the moss-green (`#5D7052`) family already used by "learning" and the open-bubble highlight, not another shade of it.
**Patterns to follow:** The existing `status === "new"` / `status === "learning"` border-color branches already in `GlossedText.tsx`; the app's existing moss/clay palette tokens.
**Test scenarios:**
- Visually confirm every word in a sample paragraph (function and content words alike) shows a clearly legible tap cue when unsaved.
- Confirm "new" / "learning" / "known" words each render distinctly from unsaved words and from each other.
- Confirm the change doesn't visually collide with the active/open-bubble highlight state.
**Verification:** Open a Learn article and visually scan a paragraph for a uniform, legible tap cue across all words.

## Risks

- Prompt changes are probabilistic — the model may occasionally still slip into a role-label, or (the opposite failure mode) confidently fabricate a wrong translation for a true zero-content function word rather than failing cleanly. There's no deterministic guarantee, only wording quality plus the probe-based spot checks in U1. A wrong gloss that lands in the shared, durable pre-gloss cache (`leveled_articles`) would be shown to every learner reading that article until someone notices and the article is re-glossed — there's no current mechanism to catch that beyond normal usage feedback, which is an accepted risk for this fix's scope.
- Widening the pre-gloss word set (U2) increases the number of words translated per article open, adding modest OpenRouter token usage on top of the account's already-low credit balance found earlier this session — not a new constraint, but this change adds to it.

## Sources & Research

Grounded directly from in-session reads of `src/lib/teaching/translate.ts`, `src/lib/teaching/words.ts`, `src/components/learn/reader/GlossedText.tsx`, `src/actions/teaching.ts`, and `src/app/globals.css` earlier in this same conversation (including a live OpenRouter probe that reproduced the batch-translation truncation bug this same file was already fixed for). No external research — local patterns for batched-translation-with-graceful-fallback are already well established and recently touched in this exact file; no security/payments/migration risk.

## Verification / Definition of Done

- `npx tsc --noEmit` and `npm run build` both green.
- A throwaway probe (following the `active/probe-*.mjs` convention already used throughout this project) confirms function words translate contextually in at least 2 target languages.
- Live check on the local dev server: opening an article shows every word with a visible tap cue, and tapping a function word (pre-glossed or on-demand) shows a real translation.
- `npm run i18n:check` stays green (no new UI copy expected).
