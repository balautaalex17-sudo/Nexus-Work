# Nexas — Feature Roadmap (single source of truth)

Every feature Alex wants to build, in the order I'd build them, with what's reused, the risk-killer, and rough effort.
Supersedes the old `liked-ideas.md` and consolidates the ideation outputs in `active/ideation/05-features-ranked.md` + `06-features-plan.md`.

**Two tracks.** **Track A — exam prep** ("help you PASS"): Phases 0-8 below, the production plan. **Track B — Teaching Mode** ("help you LEARN" the language): a separate acquisition track, summarized near the end of this doc, with full detail in [teaching-mode-roadmap.md](teaching-mode-roadmap.md). They share the engine and data and run in parallel.

Last updated: 2026-06-20

---

## Ordering logic (why this sequence)

1. **Make existing practice teach better before adding more of it.** The feedback layer is the highest quality-per-hour lift, reuses the graders, and every current user benefits immediately.
2. **Build the read-only diagnostic layer next.** It's cheap (the data already exists in `history` + `mistake_log`), and it creates the **score-renderer** that the mock report and teacher gradebook later reuse.
3. **Close the loop with drilling.** Turning tracked mistakes into targeted practice is the highest-ROI learning mechanism; it's seeded by the placement test from the previous phase (fixes cold-start).
4. **Deepen speaking.** One Azure Pronunciation Assessment integration (same subscription) unlocks a whole differentiated cluster cheaply.
5. **Build the heavy shared primitives** (PDF renderer, `sessions` table, custom test builder) as exam-realism features — because expansion and teacher mode both need them.
6. **Expand coverage** (IELTS → Spanish → French → TOEFL) — now cheap because PDF + native-language layer + authenticity rigor already exist.
7. **Teacher/classroom last among the big themes** — it's the most infrastructure (multi-tenant RLS) and it reuses everything above.
8. **Integrations + accessibility polish** — portability and reach; valuable, not blocking.

**Rule that drives the whole order:** build each shared primitive once, early, so later features get cheaper. The two themes Alex named first (expansion, teacher mode) deliberately come *after* the cheap learner layer they sit on top of — not because they're less important, but because doing them first would mean building the score-renderer, PDF, and native-language layer twice.

---

## Shared primitives (built once, reused everywhere)

| Primitive | Built in | Reused by |
|---|---|---|
| Explanation layer (per-item AI explanation, cached + accuracy-gated) | Phase 1 | drilling, listening traps, teacher feedback |
| Native-language (L1) layer | Phase 1 | all exams, expansion, accessibility |
| Score-renderer / dashboard | Phase 2 | mock score report, teacher gradebook, class dashboard |
| Drilling engine (over `mistake_log`) | Phase 3 | study planner, teacher homework targeting |
| Azure Pronunciation Assessment integration | Phase 4 | heatmap, fluency, word-stress, shadowing |
| `sessions` table (refresh-safe multi-step state) | Phase 5 | full timed mock, future timed flows |
| PDF renderer | Phase 5 | teacher printable tests, offline worksheets, completed-test export, IELTS sheets |
| Custom test builder | Phase 5 | teacher assign-a-test, mock assembly |
| Bake-off authenticity rigor (gold exemplars + key-check, in `active/cambridge-bakeoff/`) | already exists | every new exam/language |

---

## Phase 0 — Quick wins (≈1 day total)
Trivial, instant UX value, pure reuse. Ship first to build momentum.

1. **Audio playback speed + segment replay** — speed selector (0.75–1.5×) + "replay last 5s" on the listening player. Reuses the existing seekable `SequencePlayer`. Effort: Low.
2. **Single-part repeat drill** — a "give me another like this" button that re-invokes `generateExerciseAction` with the same exam/part/topic. Effort: Low.

---

## Phase 0b — Account & Settings (foundational — start early, grow continuously) (≈2–3 days for the basics)
Table-stakes account management + one settings hub that the per-feature preferences plug into as they ship. Not glamorous, but everything else assumes it exists.

**Account management:**
- Profile (display name, target exam, exam date, native language, CEFR level once placement exists) — on top of the existing Supabase auth.
- Change email / change password / sign out of all sessions.
- **Delete account + export my data** — a real GDPR obligation once you have EU users; build it with the basics, not later.
- Billing/subscription management — stub now, wire when payments exist.

**Settings hub** (aggregates preferences other phases introduce, so they have a home):
- Language — UI language + native-language explanations toggle (Phase 1).
- Audio — default playback speed (Phase 0).
- Accessibility — text size, dyslexia-friendly font, low-bandwidth mode (Phase 8).
- Study — target exam + exam date (feeds the Phase-3 planner), notification/email preferences (Phase 8 digest).

**Reused:** existing Supabase auth + user/`profiles` data. **New:** a settings UI shell + `profiles` preference columns/JSONB.
**Risk-killer:** ship the delete/export path together with the account basics — retrofitting GDPR deletion later is painful and you'll have real EU users from day one.

---

## Phase 1 — Smarter feedback (the "it teaches now" layer) (≈2–3 days)
Goal: turn scores into lessons. Highest perceived-intelligence lift; reuses the graders.

1. **Per-question wrong-answer explanation** — why the answer is right/wrong + why each distractor is a trap. One batched `chatJson` call after grading, keyed by existing item keys. Reuses the `verifyAlternativeAnswers` pattern.
2. **Listening distractor-trap explanation** — same idea, points to where in the transcript the answer was and why the trap fired.
3. **Writing feedback with sentence-level rewrites + model paragraphs** — extend the writing grader's output with 2–3 weak sentences rewritten + a model opening/closing.
4. **Speaking turn-by-turn annotated feedback** — segment the transcript by turn, flag grammar/pronunciation per turn.
5. **Native-language explanations + native-language UI** — show explanations (and UI) in the learner's L1; this is also expansion infrastructure.

**Reused:** graders, `mistake_log`, review UI. **New:** an explanation field + a translation pass, both cached by content-hash.
**Risk-killer:** a confidently-wrong explanation teaches a misconception. Generate alongside the exercise, cache, and **gate by level** — stricter for A1/A2 (constrain length/vocab, run an extra verification pass, degrade to no-explanation rather than risk it).

---

## Phase 2 — Know where you stand (diagnostics, read-only) (≈2–3 days)
Goal: answer "am I ready?" using data you already store. Builds the reusable score-renderer.

1. **Skill breakdown dashboard** — accuracy per skill and per sub-skill (which of R/W/L/S, which part type) over `history.per_item`.
2. **Exam readiness estimate** — a per-skill + overall readiness %, weighted by the exam's mark scheme (hardcoded weights, no AI).
3. **Official-format score report (the score-renderer)** — CEFR bands per skill in the Cambridge statement-of-results style. **Build this as the shared renderer** the mock + gradebook reuse.
4. **Progress-over-time chart** — accuracy trend by week from `history.created_at`.
5. **Placement test → CEFR level** — a short mixed-level cross-skill test that sets the learner's starting level (also seeds Phase 3's drilling).

**Reused:** `history`, `mistake_log`. **New:** mark-scheme weight table, a chart component, the placement flow.
**Risk-killer:** readiness % must be transparently mark-scheme-weighted, never a black box.

---

## Phase 3 — Practice what you're weak at (the drilling system) (≈2–3 days)
Goal: close the learning loop. Spaced/targeted practice on the learner's own mistakes — the single highest-ROI learning mechanism.

1. **Automatic weak-area detection** — recompute lowest-accuracy parts from `history`, surface "do this next."
2. **Weakness-targeted drill mode** — generate a *fresh* exercise on the weak pattern (not a repeat) by passing the pattern as a topic constraint.
3. **Spaced-repetition mistake queue** — resurface past mistakes from `mistake_log`. Ship naive (oldest-unresolved-first, reuse `MistakePracticeSession`) → upgrade to SM-2 scheduling (v2).
4. **Mistake-pattern classifier + weekly summary** — group mistakes into named categories ("negative prefixes", "preposition choice") + a one-paragraph analysis.
5. **Vocabulary/grammar error log → drills** — drill the specific words/structures the learner keeps missing, in context.
6. **Exam-date study planner + daily task** — backward-scheduled "do this today" plan to the exam date; reorders by weak areas.
7. **Weakness drill schedule + readiness %** — the planner + readiness estimate combined into a daily triage view.

**Reused:** `mistake_log`, `MistakePracticeSession`, the generator, Phase-2 readiness. **New:** scheduling logic + a pattern tag model.
**Risk-killer:** cold start — new users have no mistakes yet; seed the queue from the placement test + first mock.

---

## Phase 4 — Speaking & pronunciation depth (≈2–3 days)
Goal: go deep on the hardest skill. One integration unlocks the cluster.

1. **Per-phoneme pronunciation heatmap** — swap the STT call for **Azure Pronunciation Assessment** (same key/region) → colour-coded per-word/phoneme accuracy; tap a word to hear the model.
2. **Fluency & pacing metrics** — WPM, filler rate, pause ratio from the transcript timestamps (no extra API).
3. **Word-stress & intonation drill** — a micro-drill on commonly mis-stressed exam words, scored by syllable.
4. **Shadowing loop** — hear the model answer → record yourself → compare scores side by side. Reuses TTS + the VAD recorder.
5. **End-to-end speaking interview simulation** — the full exam speaking parts in sequence with an annotated transcript + per-criterion scores.

**Reused:** the whole speaking pipeline, TTS, STT. **New:** the Pronunciation Assessment response handling + heatmap UI.
**Risk-killer:** browser webm-opus mic input may be unreliable for assessment — degrade gracefully to the existing grading.

---

## Phase 5 — Exam realism + shared primitives (≈4–5 days)
Goal: build the heavy reusable infrastructure (PDF, sessions) as exam-realism + custom-content features.

1. **`sessions` table + full timed mock exam** — all parts in official order/timing, strict conditions, single submit; refresh-safe via the new `sessions` table (**build the table before the UI**). Ends in the Phase-2 score report.
2. **Timed part-pacing trainer** — per-part elapsed time vs the official budget + a pacing trend.
3. **PDF test + answer-key export (the PDF primitive)** — render any exercise (or assembled test) to a printable student sheet + a separate answer key. Listening degrades to transcript + an audio link/QR.
4. **Offline printable worksheets** + **export completed test + key as PDF** — same renderer, different entry points.
5. **Custom test builder** — pick parts/level/topic → generate a full test (parallel generation), save it. Reused by teacher mode.
6. **Paste-your-own-text → generate exercises** — turn any pasted text into exam-format exercises.
7. **Custom word-list → in-context drill** — drill a supplied vocab set inside generated passages.

**Reused:** generator, score-renderer. **New:** `sessions` table, PDF renderer, test-builder UI.
**Risk-killer:** mock session state must be server-persisted (not localStorage-only) so a refresh/tab-close doesn't lose a live sitting.

---

## Phase 6 — Exam & language expansion (≈1–2 weeks, IELTS first)
Goal: multiply coverage on the agnostic engine. Now cheap because PDF + L1 + authenticity rigor exist.

1. **IELTS** — General Training Writing Task 1 (letter, lowest-build) → Academic Writing Task 2 (reuses the writing path) → Academic Writing Task 1 (charts — the one genuinely new task type) → Reading/Listening/Speaking on the 9-band scale.
2. **Spanish DELE/SIELE** — Azure has es-ES/es-MX voices; mostly prompts + rubric + locale. (Recommended next after IELTS — bigger market, easier authenticity check.)
3. **French DELF/DALF** — reuses the Spanish locale/voice plumbing; strong immigration demand.
4. **TOEFL iBT integrated task** — read + listen + write synthesis (a new multi-modal exercise type chaining existing parts).

**Reused:** the whole engine, PDF, L1 layer, bake-off harness. **New:** per-exam prompt templates, rubrics/scales, a few task types.
**Risk-killer:** per-format authenticity — each new exam needs its own gold exemplar + key-check pass (reuse `active/cambridge-bakeoff/`); don't ship a format you can't make authentic.

---

## Phase 7 — Teacher / classroom (≈1 week, minimal first)
Goal: the teacher theme. Most infrastructure (multi-tenant RLS); reuses every primitive above.

1. **Minimal teacher mode** — a teacher account type + read-only view of a student's attempts (the score-renderer scoped to one student). Ship this first; it's a complete jury story at low RLS risk.
2. **Classes + join codes** — `classes` + `class_members` tables; the keystone migration.
3. **Auto-graded gradebook** — one row per student × assignment over `history`; reuses the score-renderer.
4. **Homework assignment with deadline + auto-lock** — assign an exercise/test to a class, auto-grade after the deadline.
5. **Class weak-area dashboard** — the Phase-2 dashboard aggregated across a class.
6. **Assign a custom test / printable test** — reuses the Phase-5 builder + PDF.

**Reused:** dashboard/score-renderer, PDF, custom test builder, graders. **New:** multi-tenant data model + cross-user RLS.
**Risk-killer:** RLS is where data leaks; design it carefully and ship the read-only minimal version before the full gradebook.

---

## Phase 8 — Integrations, onboarding & accessibility (≈1 week)
Goal: portability, onboarding and reach. Independent, do as time allows.

1. **Shareable read-only progress link** — a signed, expiring URL of a student's progress for a teacher/parent.
2. **Export mistakes to Anki (.apkg)** + **export to CSV** — for spaced repetition elsewhere.
3. **Weekly email digest** — what you did, weakest part, what to do next.
4. **Calendar / iCal study schedule export** — put the study plan on the user's calendar.
5. **Low-bandwidth mode** — defer audio synthesis, transcript-first, text alt for images.
6. **Dyslexia-friendly reading mode** — font/size/spacing options site-wide.
7. **Guided help & onboarding walkthrough** — an interactive, animated tour that explains the whole app and each feature: a first-run product tour (highlight + tooltip/coachmark steps) plus short animated, optionally narrated walkthroughs per feature, replayable any time from a Help menu. A lightweight first-run tour can ship earlier alongside onboarding (Phase 0b); the full animated walkthrough of all features belongs here, once the feature set is stable enough to be worth narrating. Reuses Azure TTS if you want voice-over; the steps are a small client-side coachmark library over the existing UI. Strong InfoEducație demo asset — it explains the product in under a minute. Effort: Low-Med (basic tour) → Med (full animated walkthrough).

**Risk-killer:** keep the tour steps data-driven (a config list of target + copy), so they don't rot every time the UI changes. (And: the share-link must be a scoped, expiring token — no auth bypass beyond the intended student.)

---

## Track B — Teaching Mode (a separate acquisition track) (FOCUS MODE)

Everything above (Phases 0-8) is **Track A: exam prep** ("help you PASS"). Teaching Mode is **Track B: actually learning the language** ("help you LEARN", A2 → B1 → B2). Same app, engine, and data; separate route and flow. **Full plan: [teaching-mode-roadmap.md](teaching-mode-roadmap.md).**

**Why it belongs in the roadmap:** it widens the top of the funnel (people not yet ready for an exam — most of the market), reuses ~90% of the engine, and feeds exam-prep for free (it writes to the same `mistake_log`). The arc is "learn here → then certify here."

**The spine (three interlocking systems):**
- **Personal Language Graph** — a per-user model of the words/chunks/structures you know + SRS state. The keystone; it powers coverage, scheduling, and the progress metric.
- **Output-with-Recast** — every session makes you produce (speak/write), graded against the graph and returned as a recast diff ("you said X → the natural way is Y"). The acquisition spine AND the market gap (unlimited real speaking practice, cheap).
- **i+1 Input** — AI content on chosen topics kept at 95-97% known-word coverage, glossable + TTS.

**The reader + living dictionary (main surface):** tap any word → instant translation in your language; save words AND expressions (with their sentence as context); every word shows as new/learning/known, so the dictionary IS the graph made visible and your known-word count IS your level score (eRVS). Plus: review seeded into the next article, auto-difficulty from tap rate, suggested collocations, listen+read, L1 false-friend alerts, and a translation-depth toggle that weans you off your language.

**Beating laziness (production must be unavoidable but tiny):** don't ask people to "practice using words" — bake production into chatting (the AI baits your due words out of you), never show a blank page (recognize → fill-the-gap → say-it-free per word), prefer voice, gate the next article behind one in-flow word, and reward with being understood, not points. Design rule: **assume zero willpower.**

**Grammar:** taught by correction in context + error-triggered micro-explanations (not rule-lectures), with a pull **Theory Notebook** — curated theory Alex provides + a personal notebook of your mistakes/words/notes — that corrections deep-link into.

**Leveling:** advance A2 → B1 → B2 only when vocabulary + producible grammar + CEFR can-do milestones all pass; content stays a little above you so you're always pulled upward. Headline metric = estimated Receptive Vocabulary Size (predicts ~72% of reading proficiency).

**Build slices (effort + detail in the linked doc):**
- **T0** (days): `mode` column + Replay Journal / Level Portrait — DB seam + visible progress fast.
- **T1** (~1-2 wk): adaptive conversation + recast (graph stubbed) + curriculum config + content wrapper — the demo + the speaking gap.
- **T2** (~1 wk): daily loop shell + Clickable Reader (tap-translate, save words/expressions) + listening + minimal pronunciation.
- **T3** (~2-3 wk): the Personal Language Graph (harvest → validate → lemmatize → SRS → coverage) — the #1 risk; **a credible product first exists here.**
- **T4** (~1-2 wk): retention — calibrated eRVS + can-do checks + Living Dictionary (word-status) + topic feed + bring-your-own-content + placement + L1 layer + Theory Notebook.
- **T5** (later): depth — error-triggered grammar → (deferred) readiness-gated syllabus → scenario role-plays → chunk builder.

**Status:** exploratory track running parallel to Track A. Promote it into [STRATEGY.md](../STRATEGY.md) as a second pillar only after T3-T4 validates (graph harvest measured-clean + learners returning).

---

## Rough timeline

| Phase | Theme | Effort |
|---|---|---|
| 0 | Quick wins | ~1 day |
| 0b | Account & Settings (foundational) | ~2–3 days basics |
| 1 | Smarter feedback | ~2–3 days |
| 2 | Diagnostics (+ score-renderer) | ~2–3 days |
| 3 | Drilling system | ~2–3 days |
| 4 | Speaking depth | ~2–3 days |
| 5 | Exam realism + PDF/sessions primitives | ~4–5 days |
| 6 | Expansion (IELTS → Spanish → French → TOEFL) | ~1–2 weeks |
| 7 | Teacher/classroom | ~1 week |
| 8 | Integrations, onboarding & accessibility | ~1 week |

Phases 0–3 give a strong, complete individual-learner demo fast. Phases 6–7 are the breadth headline (expansion + teacher) for the competition.

**Track B (Teaching Mode) runs in parallel:** T0 (days) → T1 (~1-2 wk) → T2 (~1 wk) → T3 (~2-3 wk, the risky graph) → T4 (~1-2 wk) → T5 (later). A credible Teaching Mode product first exists at end of T3. Don't run two heavy builds at once as a solo dev — interleave the cheap wins (Track A Phases 0-3 + Track B T0-T1), then pick one track to push deep at a time.

---

## Open decisions for Alex

1. **Teacher mode for the competition** — ship the minimal read-only version first (full multi-tenant gradebook is the costliest, leakiest item; do it after). *Recommended.*
2. **Next language after IELTS** — Spanish DELE first (bigger market, easier authenticity check), French second. *Recommended.*
3. **Explanation accuracy gate** — make it level-aware: lenient for B2+, strict for A1/A2 (degrade to no-explanation rather than encode a misconception in a beginner). *Recommended.*
4. **SM-2 now or later** — ship naive drilling (oldest-unresolved-first) in Phase 3, upgrade to true SM-2 scheduling as a fast-follow. *Recommended.*
