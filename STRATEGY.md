---
name: Nexas
last_updated: 2026-06-20
---

# Nexas Strategy

## Target problem

People preparing for high-stakes English exams (Cambridge, IELTS, and beyond) can practice endlessly but can't get trustworthy feedback on the hardest skills — writing and speaking — or an honest answer to "am I ready?". The crux: real exam feedback needs a human examiner or tutor, which is expensive and scarce, so most candidates self-study with static materials that never tell them why they're wrong.

## Our approach

Use AI to grade writing and speaking against the real exam rubrics, instantly and on demand, so trustworthy feedback and a readiness signal become free and abundant instead of scarce. A faithful, exam- and language-agnostic engine is *how* that feedback is made trustworthy and cheap to scale across exams and languages.

## Who it's for

**Primary:** The self-studying exam candidate — preparing alone for a high-stakes English exam (Cambridge/IELTS, and any exam or language Nexas supports), on a deadline, without an affordable tutor, and often most anxious in the final weeks before the test. They're hiring Nexas to get trustworthy feedback on their writing and speaking and an honest "am I ready?" on their own time.

**Secondary:** Teachers preparing students for these exams — hiring Nexas to auto-grade writing/speaking and generate and print real practice tests, so feedback scales without hours of marking.

## Key metrics

<!-- Proposed from context, not yet interviewed — refine on a /ce-strategy re-run. -->

- **Feedback accuracy / calibration** — agreement between Nexas's predicted band and real exam outcomes, plus the share of users who rate writing/speaking feedback accurate. The core trust signal. Measured: predicted-vs-actual pairs + in-app feedback ratings.
- **Weekly active practice depth** — exercises completed per active user per week, and the share that include writing or speaking (the hard parts). Leading indicator. Measured: the `history` table.
- **Measured skill improvement** — score/CEFR or readiness-% gain per active learner over time (first mock vs latest). The real outcome; can regress. Measured: `history` over time.
- **Retention through exam date** — share of users who keep practicing from signup to their target exam date. Measured: sessions vs the study-plan date.

## Tracks

### Feedback & grading quality

The AI grading and explanation engine for writing, speaking, and answers, calibrated to the real exam rubrics.

_Why it serves the approach:_ it *is* the spine — the trustworthy feedback the whole product promises.

### The agnostic exam engine

Generation plus authenticity rigor (gold exemplars + answer-key checks) that makes adding new exams and languages cheap and faithful.

_Why it serves the approach:_ it makes the feedback scalable across exams and languages without losing trust (IELTS, DELE, DELF, TOEFL…).

### The learner loop

Diagnostics, drilling, and study planning that turn feedback into measurable improvement (placement → readiness → spaced and targeted practice).

_Why it serves the approach:_ it converts trustworthy feedback into the outcome the learner is hiring for — passing.

### Teacher & classroom

Classes, an auto-graded gradebook, and printable tests.

_Why it serves the approach:_ it serves the secondary persona with the same engine from the supply side.

## Milestones

- **2026** — InfoEducație 2026 (national computer-science competition; the near-term external deadline Nexas is being built toward — exact date TBD).

## Not working on

- Paid marketing / growth-channel and monetization tactics — deferred; the focus is the product itself for now.
- Flashy "wow" gimmick features — rejected in favor of features with real, repeated use.
