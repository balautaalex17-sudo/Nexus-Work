# Research & Ideation Plan — "Teaching Mode" (actually learning the language)

A workflow for researching and designing a **separate** direction for Nexus: actually *teaching* someone the
language (acquisition over time), as opposed to the current **exam-prep engine** (assessment + feedback for
people who already roughly know the language and need to pass Cambridge/IELTS).

This document is the *process*, not the answer. It says what to research, in what order, and how we'll ideate
once we're grounded. Output of running it = a separate "Teaching Mode" concept doc.

Created: 2026-06-20 · Status: plan (not yet executed)

---

## The framing (what we're exploring)

Two different problems:

- **Exam prep (today):** "Help me *pass* the test." The learner already has the language; the product gives
  trustworthy feedback on the hard skills and an honest readiness signal. (This is `STRATEGY.md`.)
- **Teaching mode (this exploration):** "Help me *learn* the language." Take a learner from lower proficiency
  toward real competence through actual acquisition — vocabulary, grammar, listening, speaking — not exam drilling.

These are different in pedagogy, content, UX, and success metric (months-long proficiency gain vs test-day
readiness). So we keep teaching mode a **separate track** — it shares the engine where sensible but is not
allowed to distort the exam-prep product. Whether it ever becomes a second pillar of `STRATEGY.md` is a
decision we make *after* this research, not before.

---

## Phase 0 — Scope (resolve before researching)

Five decisions that shape the whole research. My recommendation for each; confirm or redirect.

1. **Separate product or a mode inside Nexus?** → *Rec: a separate MODE/track inside the same app*, sharing the
   engine (generation, TTS/STT, grading, mistake data) but with its own curriculum, lesson types, and UX. A
   second app doubles overhead; a mode lets the exam-prep funnel feed the teaching mode and vice-versa.
2. **Proficiency range first?** → *Rec: lower-intermediate build-up (A2 → B1 → B2)* before true-beginner (A0).
   Nexus already attracts exam-bound learners with gaps; teaching them up to exam level is the natural bridge,
   and true-beginner onboarding is a much larger build. Revisit A0 later.
3. **Language first?** → *Rec: English* (reuse everything), then mirror to the expansion languages
   (Spanish/French) once the model is proven.
4. **Relationship to exam prep?** → *Rec: teaching mode builds competence → exam-prep mode certifies/drills for
   the test.* They share the engine and the learner's skill/mistake data. The "learner loop" already on the
   roadmap (diagnostics, drilling, study plan) is the overlap seam.
5. **What does success mean here?** → *Rec: measured proficiency gain over time (acquisition)*, not exam
   readiness. The exact metric is itself a research question (see Workstream C).

---

## Phase 1 — Research (4 parallel workstreams)

Each workstream produces a short written brief. Don't ideate before these exist — grounding is what made the
earlier runs converge.

### A. SLA & pedagogy — how acquisition actually works
The science of second-language acquisition: comprehensible input (Krashen's i+1), the output/interaction
hypotheses, spaced retrieval, the lexical approach (frequency vocab + chunks/collocations), task-based and
content-based learning, the affective filter (anxiety), the silent period, shadowing/pronunciation. 
*Tools:* `literature-research` skill + academic sources. 
*Output:* a pedagogy brief — the mechanisms that genuinely move proficiency, ranked by evidence × buildability with AI.

### B. Competitive teardown — how others teach, and where they fail
Map the real teaching products and their pedagogy models: Duolingo (gamified SRS, weak at real production/
speaking), Babbel/Busuu (dialogue-based), Pimsleur/Michel Thomas (audio, spaced recall), Language Transfer
(thinking method), Dreaming Spanish + the comprehensible-input movement (input-first), LingQ (input + SRS),
Assimil, Anki/Refold (immersion + SRS), italki (human tutors). 
*Tools:* `firecrawl` / web research. 
*Output:* a teardown matrix (pedagogy · strength · gap) + the unmet need an AI-native teacher can own.

### C. Curriculum & progression design — how to structure "learning"
How a language curriculum is sequenced: CEFR can-do descriptors as the skeleton, frequency-based vocabulary
sequencing, grammar progression, placement, and a mastery/progression model. How to *measure* acquisition
(the success metric from Phase 0.5). 
*Tools:* CEFR/official frameworks + web. 
*Output:* a draft curriculum + progression model + a candidate acquisition metric.

### D. Tech feasibility — what the engine gives us vs what's new
What Nexus already does that teaching can reuse (AI generation, auto-grading, Azure TTS/STT, pronunciation
assessment, real-time conversation, mistake/skill tracking) vs what's genuinely new (a curriculum engine,
lesson types, comprehensible-input content generation, adaptive AI tutoring/explanation, conversation-as-a-
lesson, an SRS scheduler). What frontier AI uniquely unlocks for *teaching* (a patient infinite tutor,
on-demand level-tuned input). 
*Output:* a reuse-vs-build map + the architectural **seam** that keeps teaching mode separate from exam prep.

---

## Phase 2 — Synthesize a research brief

Merge A–D into one grounded brief: the acquisition mechanisms to build on, the competitive gap to own, a draft
curriculum/progression model, the success metric, and the reuse/build seam. This brief is what grounds the
ideation so the agents reason from evidence, not vibes.

---

## Phase 3 — Ideation workflow (multi-agent, grounded in the brief)

Same pipeline that's worked all session (runs on the plan, Opus synth, max effort):

1. **10 blind diverge agents (sonnet)** — lenses tuned to teaching/acquisition, each grounded in the Phase-2 brief.
   Candidate lenses: comprehensible-input-first · conversation-as-the-lesson · lexical/chunk-based ·
   SLA-radical/first-principles · true-beginner onboarding · immersion-content generation · motivation & habit ·
   adaptive AI-tutor · how-to-measure-acquisition · cross-domain (steal from music/sport/games).
2. **Opus rank** — cluster, score on **learning efficacy (evidence-backed) × engagement × buildability-on-engine ×
   differentiation**, surface outliers, pick finalists.
3. **3-lens debate (sonnet × rounds)** — pedagogy / learner-engagement-&-retention / build-realism — converge.
4. **Opus synth** — write the concept.

Constraints carried from earlier runs: **plain descriptive names, no gimmicks, no marketing** — features with
real use; favor reuse of the existing engine; respect the solo-founder build budget.

---

## Phase 4 — Output: the Teaching Mode concept doc

A standalone doc (separate track) covering: the **pedagogy spine** (the one acquisition mechanism that organizes
the rest), the **lesson/loop types**, the **curriculum & progression model**, the **reuse-vs-build seam**, a
**phased build order**, the **success metric**, and **how it sits beside the exam-prep roadmap** (shared engine,
separate UX/curriculum). Plus the decision: keep it a separate exploratory track, or promote it into
`STRATEGY.md` as a second pillar ("help you pass" → also "help you learn").

---

## Separation principle (the rule that keeps it clean)

- **Shared (reuse):** the generation engine, Azure TTS/STT + pronunciation, grading primitives, the learner's
  skill/mistake data, account/settings.
- **Separate (new):** the curriculum/progression model, lesson/content types, the teaching UX and loop, and the
  acquisition success metric.
- Build teaching mode behind its own seam so exam-prep stays simple and neither distorts the other.

---

## Sequence & tooling

| Step | What | Tool | Output |
|---|---|---|---|
| 0 | Scope decisions | this doc + your call | locked scope |
| 1 | Research A–D (parallel) | `literature-research`, `firecrawl`, web | 4 briefs |
| 2 | Synthesize | me | one grounded research brief |
| 3 | Ideation run | multi-agent pipeline (Opus synth) | ranked concept + debate |
| 4 | Concept doc | me / `ce-plan` | Teaching Mode concept + phased plan |

Grounded in `STRATEGY.md` and `docs/roadmap.md`; the result is a *separate* track until we decide it merges.
