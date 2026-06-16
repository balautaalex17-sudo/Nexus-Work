# Cambridge Research Brief (U1)

Ground-truth target definition for the format-and-difficulty research. The research agents (U2) fill the per-cell schema below from authoritative sources; the dossier (U3) consolidates the result.

## Purpose

Define exactly what to collect, for which exam-by-part cells, and from where, so findings are uniform and comparable. This brief is the scope contract; it is not itself authoritative on format (the dossier is, after sources are checked).

## Scope: the exam x paper x part matrix

All five Cambridge English General qualifications. The paper/part counts below are a starting scaffold to verify against current handbooks, not settled fact. Agents must confirm exact counts, timings, item counts, and 2026-current updates, and correct this scaffold where wrong.

- A2 Key (KET)
  - Reading and Writing (combined): verify part count and split (reading vs writing parts), timing
  - Listening: verify part count, timing
  - Speaking: verify part count, format, timing
- B1 Preliminary (PET)
  - Reading: parts; Writing: parts; timing
  - Listening: parts, timing
  - Speaking: parts, format, timing
- B2 First (FCE)
  - Reading and Use of English: parts (scaffold: 7), timing (scaffold: 75 min)
  - Writing: parts (scaffold: 2), timing (scaffold: 80 min)
  - Listening: parts (scaffold: 4), timing
  - Speaking: parts (scaffold: 4), timing (scaffold: 14 min)
- C1 Advanced (CAE)
  - Reading and Use of English: parts (scaffold: 8), timing (scaffold: 90 min)
  - Writing: parts (scaffold: 2), timing
  - Listening: parts (scaffold: 4), timing
  - Speaking: parts, timing
- C2 Proficiency (CPE)
  - Reading and Use of English: parts (scaffold: 7), timing (scaffold: 90 min)
  - Writing: parts (scaffold: 2), timing
  - Listening: parts (scaffold: 4), timing
  - Speaking: parts, timing

## Per-cell data schema

For every part of every paper, capture:

**Format**
- Part number and name (e.g. "Reading and Use of English Part 4: Key word transformation")
- Task type (multiple choice, multiple matching, open cloze, key word transformation, gapped text, word formation, etc.)
- Number of items / questions in the part
- Input shape (text length and genre, number of options, prompt style)
- Timing for the paper and, where stated, expected time on the part
- Marks and weighting (raw marks, whether double-weighted)
- Answer format (single letter, word(s), transformed sentence)

**Difficulty**
- CEFR level the part targets
- Expected lexical range (vocabulary band, frequency) and grammatical range
- Text length and genre/register, typical topics
- What distinguishes this level from the level below and above (the difficulty step)

**Provenance**
- Source URL and document title
- Source edition or year
- Confidence and any conflict between sources

## Authoritative sources (in precedence order)

1. Official Cambridge handbooks for teachers, per exam (the definitive format spec).
2. Official exam-format and sample-paper pages on cambridgeenglish.org.
3. Official examiner reports and assessment scales.
4. Reputable preparation publishers only to fill gaps, clearly marked as secondary.

Precedence rule: when sources conflict, the current Cambridge handbook for teachers wins; note the conflict and the editions involved. Flag any change effective in 2026.

Per-exam entry points to confirm and expand (agents find the exact current URLs):
- cambridgeenglish.org exam pages for Key, Preliminary, First, Advanced, Proficiency (each has an "exam format" section and downloadable handbook + sample papers).

## Mapping to nexus-work

The app models `EXAM_CODES = KET, PET, FCE, CAE, CPE` (`src/lib/exercises/types.ts`) and today generates reading parts 1-7, writing parts 1-2, and listening part 1. The FCE/B2 shape (Reading and Use of English with ~7 parts, Writing with 2) is closest to what the app already encodes; the dossier should make explicit where KET, PET, CAE, and CPE diverge in part count and task type, since those divergences are what the generation prompts must eventually respect.
