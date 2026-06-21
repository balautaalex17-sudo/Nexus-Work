# Nexus — Teaching Mode Plan & Roadmap

A separate **acquisition** track inside Nexus. This is a build brief, not a brainstorm — every decision below is resolved.

Last updated: 2026-06-20
Status: exploratory track (a candidate second pillar; promote into STRATEGY.md only after Slice 3-4 validates).
Sits beside: [docs/roadmap.md](roadmap.md) (exam-prep, the production roadmap) and [STRATEGY.md](../STRATEGY.md) (exam-prep / feedback-first).

---

## 1. What this is

Exam-prep Nexus answers **"help you PASS"** — grade writing/speaking against the real rubric, tell you "am I ready?". Teaching Mode answers a different question: **"help you LEARN"** — actually acquire the language (A2 → B1 → B2), not just rehearse for a test.

It is a **separate track that shares the engine**, not a feature bolted onto exam-prep. Same Next.js 15 + Supabase app, same generator, same Azure speech stack, same content-hash cache — different route, different daily loop, different data lens (a `mode` flag).

**The "learn → then certify" arc.** A learner can start in Teaching Mode at A2, build real competence, and then graduate into exam-prep to certify it. The two tracks form a funnel: acquisition feeds certification. This **strengthens** Nexus rather than diluting it because:

- It widens the top of the funnel — people who aren't ready for an exam yet (most of the market) now have a reason to be here.
- It reuses ~90% of the engine; the marginal build is the Personal Language Graph plus loop orchestration, not a second product.
- Competence transfers for free: Teaching Mode writes every error into the same `mistake_log` exam-prep already drills, so a learner who later switches to exam-prep arrives with a populated weakness profile.
- It closes the biggest market gap (see below) with assets we already own.

**The market gap it closes:** unlimited **real speaking practice with adaptive feedback at zero marginal cost**. Every competitor either caps speaking, fakes it (multiple-choice "speaking"), or charges per minute for a human. We already have the speaking stack (Azure TTS + STT + Pronunciation Assessment + real-time VAD conversation). Teaching Mode points it at acquisition instead of exam rehearsal.

---

## 2. The spine (S1 / S2 / S3)

Three interlocking systems organize everything. They are the load-bearing structure; every feature is a surface on one of them.

**S1 — Personal Language Graph.** A per-user model of known words / chunks / structures plus SRS state. The keystone substrate. Everything else reads from or writes to it. This is the hard part (see Risks).

**S2 — Output-with-Recast.** Every session ends in speaking or writing, graded against the graph, returned as a **recast diff** — the learner's output with corrective recasts shown inline (what you said → the natural way to say it, with the delta highlighted). This is both the forced-output spine of acquisition (SLA: output under pressure + corrective recast is where learning consolidates) **and** the market differentiator (the unlimited-real-speaking gap).

**S3 — i+1 Input.** AI-generated content on learner-chosen topics, gated to **95-97% known-word coverage** (the i+1 comprehensible-input band — challenging but decodable), glossable on hover and playable via TTS.

### How they interlock

```
        chosen topic
            │
            ▼
      ┌──────────┐   harvested words    ┌──────────────────────┐
      │ S3 i+1   │ ───────────────────▶ │ S1 Personal Language │
      │  Input   │ ◀─────────────────── │        Graph         │
      └──────────┘   coverage gate      └──────────────────────┘
                                          │            │
                              schedules   │            │ calibrates
                              S2          ▼            ▼
                            ┌────────────────┐   (gates S3 difficulty)
                            │ S2 Output-w-   │
                            │    Recast      │
                            └────────────────┘
                              │            │
                  words+errors│            │ errors
                              ▼            ▼
                      S1 (write-back)   mistake_log  ──▶ exam-prep (free transfer)
```

- **S3 feeds S1.** Words the learner meets in input get harvested into the graph (seen → toward known).
- **S1 calibrates S3.** The graph's known-word set is what lets S3 compute coverage and pick i+1 content; it also **schedules S2** (production-weighted SRS decides what today's output must exercise).
- **S2 feeds S1 AND `mistake_log`.** Output errors and newly-produced words write back to the graph; the same errors write to the shared `mistake_log` — **zero custom integration** to hand competence to exam-prep. Exam-prep reading can passively update the graph too.

That last arrow is the strategic payoff: Teaching Mode and exam-prep share one competence substrate without either knowing about the other's internals.

---

## 3. The core daily loop

**Input-skewed, not 1:1.** Acquisition needs volume of comprehensible input far more than it needs balanced turn-taking. Target **input : output ≈ 3-4 : 1 at A2-B1** (shift toward more output as the learner climbs to B2).

```
[0] WARM RETRIEVAL      production-weighted SRS — only when the graph exists.
                        Quick recall of due items, weighted toward production not recognition.

[1] INPUT BLOCK         the heavy part. Two sub-blocks:
    (heaviest)          • i+1 topic READER on the chosen topic, gloss-on-HOVER
                          (NOT pre-taught — hovering preserves incidental acquisition).
                        • a LISTENING-comprehension segment (reuse Azure TTS + the seekable player).
                        Words met here are harvested to the graph.

[2] OUTPUT BLOCK        the longest INTERACTIVE block: adaptive conversation /
    (longest            story continuation / scaffolded role-play.
     interactive)       Must use today's target chunks. Minimal pronunciation feedback
                        (Azure Pronunciation Assessment) appears from EARLY, not deferred,
                        to prevent fossilization.

[3] RECAST DEBRIEF      the recast diff: errors shown as corrective recasts.
                        Errors + new words written back to the graph AND to mistake_log.
```

Pedagogy corrections baked in (do not regress these):

- **Listening is a first-class block in the loop**, not an afterthought. Reuse the existing TTS + seekable `SequencePlayer`.
- **Gloss-on-hover, never pre-teach.** Showing a vocab list before the reader kills incidental acquisition — the single most important SLA correction here. The word is glossed only when the learner reaches for it.
- **Input volume matters.** The earlier 15-min 1:1 sketch was too input-light. Sessions can run longer and **chain** (finish one topic reader, start another) — input volume is the point, so let motivated learners keep reading/listening.
- **Pronunciation feedback from early.** Don't defer it; fossilized pronunciation is hard to reverse. It rides the Azure Pronunciation Assessment we already have.
- **Graceful collapse to [2]+[3] on a short day.** If the learner has five minutes, skip [0]/[1] and run a single output turn + recast. The loop must never feel like an all-or-nothing chore.

---

## 3b. The Theory Notebook (reference layer — pull, not lectures)

A searchable reference the learner **opens when they want the "why,"** never a wall of rules pushed before practice. It is the explicit-knowledge companion to the implicit, acquisition-first loop. Two halves:

- **Curated Theory** — structured grammar + usage theory (rules, clear explanations, worked examples), organized by CEFR level and topic. This is **content Alex provides**, stored as static MDX/config (the same version-controlled, no-DB pattern as the curriculum, K2). Every in-context correction links into it: a recast (S2) or an error-triggered micro-lesson (Slice 5) shows "you said X → Y" plus a **"read more"** that opens the exact entry. That deepens the implicit teaching without turning the loop into a lecture.
- **Personal Notebook** — auto-assembled from the learner's own data: their recurring mistakes (`mistake_log`), the words/chunks they've met and are learning (the Language Graph), and the micro-explanations they've already seen — plus a space for their own notes/highlights. It is *their* book, it grows as they learn, and it doubles as a review surface (entries link back into SRS).

**Why it fits the method:** acquisition stays input → output → correction first; the notebook is the reference you *reach for*, and because every correction can link to a full entry, the two reinforce each other. It also serves grammar-minded learners (and teachers) who want to study a rule explicitly, without forcing rules on everyone. It is a **reference surface fed by the spine, not a fourth spine system.**

---

## 3c. The Reader + Living Dictionary (the input surface)

How S3 (input) and the Personal Notebook actually look and feel to the learner. Full idea set: [docs/ideation/2026-06-20-clickable-reader-dictionary.md](ideation/2026-06-20-clickable-reader-dictionary.md).

- **Tap any word → instant translation in your language**, tap again for a fuller entry (definition, example, audio). One tap = one translation; depth is opt-in, so reading flow is never broken.
- **Word status wired to the Language Graph (the leverage).** Every word is new / learning / known. Tapping marks it "learning"; reading it later without tapping nudges it toward "known." Words render subtly by status, so the text itself shows progress and the known-word count IS the eRVS. The dictionary is the Language Graph (S1) **made visible** — one feature delivers the dictionary, the coverage gate for the next article, and the headline metric.
- **Save words AND expressions.** Tap a word, or select a span to save a chunk/collocation ("make up your mind"), with the sentence kept as context. Chunks matter more than isolated words.
- **Saved → reviewed → spoken.** Saved items enter SRS and become speaking targets (this week's saved chunks must be used in the conversation block). A lookup never dead-ends.
- **Input sources:** a daily topic feed (real news leveled to i+1 at 95-97% coverage) plus bring-your-own-content (paste any URL / article / lyrics).
- **Translation-depth toggle:** L1 gloss at low levels → in-language i+1 definition as you climb → no help, so translation never becomes a permanent crutch.

**Self-tuning refinements (all folded in):** review is seeded into the *next* article so spaced repetition happens while reading, not as a separate chore; difficulty auto-adjusts from your tap rate (stays at 95-97% coverage, no manual level-setting); re-reading an old article auto-promotes words you no longer tap to "known"; the app proactively suggests high-value collocations to save; an article can play as audio with the current word highlighted (read + listen + shadow from one piece); each saved word shows every sentence you've met it in; translations are L1-aware (flag false friends for your native language); tap-and-hold to hear and shadow any word.

Not a new track — this is how Slice 2's reader, Slice 3's graph, and Slice 4's notebook present to the learner as one surface.

---

## 3d. Beating laziness: making production actually happen

The hard truth: passive lookup is effortless, but **production** (recalling and using a word) is where acquisition consolidates — and lazy humans will not do effortful "use these words" exercises. The fix is not willpower or nagging. It is to **make production the unavoidable-but-tiny default of something the learner already enjoys**, and to always offer the cheapest rep that still counts.

- **Don't ask them to "practice using words" — bake production into chatting.** The conversation block asks questions engineered to pull a due word out of the learner ("So how did you *make up your mind*?"). They think they're just talking; production happens for free. Framing it as replying to a message (texting, not homework) is the lowest-resistance format there is.
- **Never a blank page — escalate per word automatically.** Each word climbs a ladder (recognize → fill the gap in a given sentence → say it free) driven by its SRS state. The app always offers the smallest ask that advances the word, so the learner never faces a big effortful prompt.
- **Voice over typing.** Saying a word in one breath (tap-and-hold to talk) is less effort than writing it; default to speech.
- **Production as a micro-gate, in flow.** To reach the next article/episode, supply one due word in one tap, inline in the reading — unavoidable but trivial, and it doubles as embedded spaced review.
- **Reward = being understood, not points.** The payoff for producing is the AI (or a story character) responding meaningfully. Humans will talk if they're heard; communication is the dopamine.
- **Consequence pull (optional, story mode).** In a scenario, you produce to advance the plot; not using the word stalls the story — production without the "practice" framing.

**Design rule: assume zero willpower.** If a production rep needs deliberate effort or a "now practice" screen, it won't happen. Shrink it, hide it inside conversation/reading, or make it the thing that advances what the learner already wants.

---

## 4. Architecture & the separation seam

The whole point of the seam is: **maximum engine reuse, hard separation of concerns, zero contamination of exam-prep.**

### What's shared (reuse, do not rebuild)

- The **generator** — `generateExerciseAction(exam, part, genre?)`. Teaching content is produced by passing the **teaching topic as `genre`**. No new exercise type, no new Zod literal, **none of the 11-file add-an-exercise-type change.** This is the key reuse insight.
- The **exercise union, normalization, and content-hash cache** — unchanged.
- **Azure neural TTS** + the seekable listening player — for the input listening block.
- **Azure STT + Pronunciation Assessment** (same subscription) — for output and pronunciation feedback.
- **Real-time AI conversation** — `speakingTurnAction`, VAD, the whole speaking stack on `feat/azure-speech-migration`. Teaching's output block reuses this; **do not rebuild it.**
- The **`history` table** + **`mistake_log` JSONB** — the shared competence substrate.

### What's new (the teaching layer)

| Key | What | Type | Notes |
|---|---|---|---|
| **K1** | `mode` column on `history` (`'exam'` \| `'teaching'`) | migration | **The hard seam.** Exam dashboards filter `mode='exam'`; teaching reads `mode='teaching'`. One column keeps the two surfaces from polluting each other's analytics. |
| **K5** | `lessons` table (session container) | migration | Stub early — the loop needs a scheduling/session concept (what's "today's lesson", chaining, resume). Even a thin row unlocks the loop shell. |
| **K2** | Curriculum config | static TS (`src/lib/teaching/curriculum.ts`) | **NOT a DB table.** 3 tracks: vocab (frequency + SRS), grammar (readiness-gated, mastered at 4/5 productions), CEFR can-do milestones. Edit a file, not a migration — fast iteration, version-controlled. |
| **K4** | Teaching content wrapper | `src/lib/teaching/generate.ts` | Wraps the existing generator + cache; maps a teaching topic → `genre`. The only bridge to the engine. |
| **K3** | **Personal Language Graph** (the hard part) | `word_knowledge` table (RLS by user) + `srs.ts` + `knownWords.ts` | Harvest / lemmatize / coverage / eRVS. **Isolated in `src/lib/teaching/` and imports NOTHING from `src/lib/exercises/`.** This isolation is non-negotiable — it keeps the graph from leaking into the exam-prep grading paths. |
| **K6** | **Theory Notebook** (reference layer) | curated theory as static MDX/config (`src/lib/teaching/theory/`, Alex-provided) + personal notebook over `mistake_log` + the graph | Pull, not push. Curated half = content + a reader UI + deep-links by entry id from recasts/micro-lessons. Personal half = a read view over existing data + a notes field. No new heavy infra. |

### Isolation rule

`src/lib/teaching/` is a one-way dependency: it may import from the shared engine seams (the generator, the caches, the speech clients), but the exam-prep code (`src/lib/exercises/`) must **not** import from `src/lib/teaching/`. The graph never becomes a hard dependency of grading. The only contact point is the shared `mistake_log` row, written through the existing column — not through a code import.

### Two decisions to settle in K3 (call them now)

- **Lemmatization.** There is no JS lemmatizer in the stack today. Two options: (a) **AI lemmatization** — batch words through the existing OpenRouter call (cheap, accurate, but a network hop per harvest); (b) a **small WASM / dictionary subset** bundled client- or server-side (no network, but a build/size cost and worse coverage on rare forms). **Recommendation: AI lemmatization, batched and cached by content-hash.** It reuses the call we already make, handles inflection robustly, and the cache means each unique surface form is lemmatized once ever. Revisit only if latency/cost shows up in measurement.
- **STT-transcript harvest.** Speech-to-text output is noisy (mis-hearings, fillers, false starts). Noisy words poison both coverage and eRVS. **Recommendation: GATE / exclude STT-transcript words from the graph until harvest accuracy is measured.** Harvest confidently from AI-generated reader/exercise text (clean, controlled); treat STT words as candidates at best, and only admit them after Slice 3 measures harvest precision.

---

## 5. Phased roadmap

The converged build order. It leads with the **WOW + cheapest slice** (the jury moment and the market gap), pulls **visible progress early**, and defers the **hard, risky graph** until the cheap value is banked. Each slice says what it unlocks.

### Slice 0 — DB seam + visible value (days)
**Build:** the `mode` column (K1) + the **Conversation Replay Journal** and **Level Portrait** (F6).
**Why first:** the Replay Journal / Level Portrait are **near-zero cost** — the data is already logged by the speaking stack — and they give the learner visible progress by **day ~3**, the cheapest month-4-6 retention saver there is. The `mode` column is the seam everything else depends on.
**Effort:** Low (days).
**Unlocks:** the hard separation seam; an early retention surface; a reason to come back before the loop even exists.

### Slice 1 — Adaptive conversation + recast (the demo) (~1-2 wk)
**Build:** the **adaptive conversation + recast engine (S2)** with the **graph stubbed**, + the curriculum config (K2) + the content wrapper (K4).
**Why this is the lead:** it's both the **jury moment** and the **market gap** (unlimited real speaking with adaptive feedback), and it's the cheapest path to a WOW because it **reuses the speaking stack** — the graph can be a stub (target chunks hardcoded from curriculum, no per-user model yet) and the recast still works.
**Effort:** Medium (~1-2 wk).
**Unlocks:** a demoable product; the S2 spine; the recast-diff surface that the graph later feeds.

### Slice 2 — The loop shell + input (~1 wk)
**Build:** the **Daily Loop shell** (F4) + the **Clickable Reader** (F3 / §3c — tap any word → L1 translation, save words **and** expressions; coverage + word-status stubbed until the graph exists) + the **listening block** (reuse TTS + player) + **minimal pronunciation** (Azure Pronunciation Assessment); + the `lessons` table (K5).
**Why now:** with S2 working, wrap it in the input-skewed [0]-[3] loop and add the input blocks. Coverage gating is stubbed (reader at a fixed level) until the graph exists.
**Effort:** Medium (~1 wk).
**Unlocks:** the full daily ritual; the input pipeline that will feed the graph; the session container.

### Slice 3 — The Personal Language Graph (the hard part) (~2-3 wk)
**Build:** K3 end-to-end: **harvest → validate → lemmatize → SRS → coverage**, with **STT noise gated**.
**Critical sequencing:** **validate harvest quality on controlled AI-generated exercise text BEFORE wiring coverage/eRVS.** A noisy harvest silently corrupts everything downstream. Build harvest → measure precision on clean reader text → only then turn on coverage and SRS. Keep STT words out of the graph until their accuracy is measured.
**Effort:** Medium-High (~2-3 wk). **This is the #1 risk.**
**Unlocks:** real per-user calibration — the reader gets real coverage gating, warm retrieval [0] turns on, output scheduling becomes personal. **This is where a credible, sticky product first exists.** (See marker below.)

### Slice 4 — Retention layer (~1-2 wk)
**Build:** the **eRVS Vocabulary Horizon** (F5, only after it has calibration data) + **Can-Do milestone checks** (F5); the reader now uses real coverage; **onboarding placement** (~10-min vocabulary-levels test) seeds the graph; **first-lesson-on-interest**; an **L1 contrastive layer** (lean on the learner's first language for targeted contrasts); the **Theory Notebook (K6)** — the **Personal Notebook** (recurring mistakes + saved words/chunks + notes, assembled over existing data) and a browsable **Curated Theory** reference (Alex's content, once provided); the **Living Dictionary** (§3c — word-status new/learning/known now live and powering eRVS) + the **daily topic feed** + **bring-your-own-content** + the **translation-depth toggle**.
**Why now:** eRVS is the headline metric but a **fragile measurement** — it only earns a UI widget once the graph has data to calibrate against. Until then, show **session count + recast-acceptance rate** as interim progress proxies (already shipped via the Replay Journal in Slice 0).
**Effort:** Medium (~1-2 wk).
**Unlocks:** the long-term retention story; a calibrated progress metric; a real onboarding cold-start fix. **A credible, sticky product is fully formed here.**

> **Marker — where a credible, sticky product first exists: end of Slice 3, fully formed by end of Slice 4.** Slices 0-2 demo well and prove the gap; Slice 3 makes it personal (the graph); Slice 4 makes it stick (progress + onboarding). Everything after is depth.

### Slice 5 — Depth (later)
**Build, in order:** (a) **error-triggered grammar micro-lessons** (the cheap half of F7) — fire a short explanation when an error type recurs, **deep-linked into the matching Curated Theory entry (K6)**; (b) **then, deferred, the readiness-gated grammar syllabus** (the expensive half of F7 — error-type detection + taxonomy + gated unlock, mastered at 4/5 productions); (c) **scenario role-plays with fading scaffolds**; (d) a **chunk builder**; (e) **frequency-gated passages**.
**Why split F7:** the syllabus is a secret-High effort item (it needs a real error taxonomy and detection). Ship the cheap micro-lesson half first; it covers most of the value. Build the gated syllabus only when the graph and error data justify it.
**Effort:** ongoing.

### Timeline at a glance

| Slice | Theme | Effort |
|---|---|---|
| 0 | mode column + Replay Journal / Level Portrait | days |
| 1 | adaptive conversation + recast (graph stubbed) + curriculum + content wrapper | ~1-2 wk |
| 2 | daily loop shell + Clickable Reader (tap-translate, save words/expressions) + listening + minimal pronunciation + lessons table | ~1 wk |
| 3 | Personal Language Graph (harvest→validate→lemmatize→SRS→coverage), gate STT | ~2-3 wk |
| 4 | retention: eRVS (calibrated) + Can-Do checks + reader uses coverage + placement + L1 layer + Theory Notebook (K6) + Living Dictionary (word-status) + topic feed + BYO content | ~1-2 wk |
| 5 | depth: error-triggered micro-lessons → (deferred) gated syllabus → role-plays → chunk builder → frequency-gated passages | later |

---

## 6. Risks & risk-killers

| Risk | Severity | Risk-killer |
|---|---|---|
| **Word-harvest noise poisons coverage AND eRVS** | **Highest (the #1 risk, Slice 3)** | Validate harvest precision on **controlled AI-generated exercise text BEFORE** wiring coverage/eRVS. Build harvest → measure → only then enable downstream. Don't trust a harvest you haven't measured. |
| **Lemmatization** (no JS lemmatizer in the stack) | Medium | Decide upfront: **AI lemmatization, batched + cached by content-hash** (recommended). Revisit only if measurement shows latency/cost pain. |
| **STT-transcript words are noisy** | Medium | **Gate / exclude STT words from the graph** until accuracy is measured. Harvest confidently only from clean reader/exercise text first. |
| **eRVS is a fragile measurement** | Medium (jury-Q&A liability) | Treat eRVS as a **UI widget AFTER calibration data exists**, never a learning driver. Until then headline **session count + recast-acceptance rate**. Never present an uncalibrated eRVS number to a jury. |
| **Input volume too low** (the 15-min 1:1 trap) | Medium (pedagogy) | Input-skewed loop (3-4:1), a real listening block in the core loop, gloss-on-hover not pre-teach, session chaining. Don't let the loop become output-balanced. |
| **Solo-founder focus split across two surfaces** | Medium | One engine, two routes, a `mode` flag — the seam keeps focus. Lead with the cheapest WOW (Slice 1). Defer the expensive syllabus (Slice 5b). Bank visible value early (Slice 0) so the long graph build (Slice 3) is de-risked motivationally. |

---

## 7. How it sits beside exam-prep + STRATEGY.md

- **Separate routes + a `mode` flag.** Two surfaces — exam-prep and teaching — share the engine and the `history`/`mistake_log` data but live on different routes. The `mode` column is the hard seam; exam dashboards filter `mode='exam'`. This keeps each surface focused and keeps the founder from building one product twice.
- **Shared engine + shared data, one-way code isolation.** The generator, caches, and speech stack are shared. The teaching code (`src/lib/teaching/`) imports the engine but the engine never imports teaching. The only data bridge is the shared `mistake_log` — Teaching Mode hands competence to exam-prep for free.
- **Exam-prep roadmap is unchanged.** [docs/roadmap.md](roadmap.md) remains the production roadmap. Teaching Mode is a parallel, exploratory track — it does not reorder or block exam-prep phases.
- **STRATEGY.md decision:** keep Teaching Mode an **exploratory track for now.** STRATEGY.md is currently single-pillar ("help you pass"). **Promote Teaching Mode into STRATEGY.md as a second pillar** ("help you pass" → also "help you learn") **only after Slice 3-4 validates** — i.e., once the graph harvest is measured-clean and the retention layer shows learners returning. Promoting earlier would commit the strategy to an unproven track; promoting after Slice 3-4 commits it to a validated one. At that point the "learn → then certify" funnel becomes a strategic asset worth headlining.

---

## 8. Open decisions for Alex (with recommendations)

1. **Lemmatization approach** — AI lemmatization (batched, cached) vs a WASM/dictionary subset.
   **Recommendation: AI lemmatization, batched + content-hash cached.** Reuses the existing OpenRouter call, robust on inflection, each surface form lemmatized once ever. Cheapest correct path; revisit only if measurement shows pain.

2. **Gate or exclude STT words from the graph at first?**
   **Recommendation: exclude (or hard-gate) STT-transcript words until harvest accuracy is measured.** Harvest only from clean AI-generated text in Slice 3; admit STT words later, behind a measured precision bar. Noisy speech words are the fastest way to corrupt coverage + eRVS.

3. **English-only first, or include another teaching language?**
   **Recommendation: English-only first.** The graph, harvest, lemmatization, and curriculum all need to be proven on one language before multiplying the surface area. The engine is language-agnostic (Azure has the voices), so a second language is a later multiplier — not a Slice 0-4 concern. Don't split focus across languages while the graph is still the #1 risk.

4. **How long before eRVS is trustworthy?**
   **Recommendation: do not headline eRVS until after Slice 4, and only once calibration data exists.** Concretely: keep it hidden through Slices 0-3; surface it in Slice 4 as a widget once the graph has real per-user data; until then show session count + recast-acceptance rate. For the jury, present the proxies confidently and frame eRVS as "calibrating," not as a hard number.

5. **Ship minimal-viable teaching after Slice 3, or wait for the retention layer (Slice 4)?**
   **Recommendation: ship after Slice 3 as a soft launch, finish Slice 4 fast.** A credible product first exists at the end of Slice 3 (the graph makes it personal). Ship it to real users then to start gathering the calibration data Slice 4 needs — Slice 4's eRVS calibration is *better with real usage*. So Slice 3 = soft launch, Slice 4 = the retention polish that makes it sticky. Don't wait for Slice 4 to put it in front of anyone; do wait for Slice 4 before calling it "done" or promoting it into STRATEGY.md.

6. **Theory Notebook content — what format, how granular?** Alex is providing the curated theory.
   **Recommendation: one MDX entry per grammar/usage point, tagged by CEFR level + topic, each with a stable `id`.** Store under `src/lib/teaching/theory/` (version-controlled, edit-a-file like the curriculum config). The stable `id` is what recasts and error-triggered micro-lessons deep-link to, so the implicit corrections and the explicit reference stay wired together. Send the material in whatever form you have it (doc, notes, table) and I'll restructure it into tagged entries.
