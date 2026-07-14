# Official exam grading criteria — reference for the AI graders

Compiled 2026-07-14 from official-source research (Cambridge, IELTS, ETS/TOEFL,
Instituto Cervantes/DELE, France Éducation international/DELF-DALF, Goethe-Institut).
Purpose: align the app's writing/speaking rubrics and listening/reading band
conversions to each exam's OWN official criteria, per level.

Current app state (the gap this fixes): `writingRubricSpec`/`speakingRubricSpec`
key by SCALE (`ielts_9band` / `toefl_30` / else `cefr`), so **Cambridge, DELE,
DELF, DALF and Goethe all share the Cambridge rubric** — only the examiner's
language/identity is swapped. IELTS and TOEFL already have their own.

Legend: ✅ official full text obtained · ⚠️ widely cited, not primary-sourced · ❌ not published.

---

## IELTS (Academic + General Training) — ALREADY CORRECT in the app

- **Writing** — 4 criteria, band 0–9: Task Achievement (Task 1) / Task Response (Task 2),
  Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy. Criteria
  weighted equally; overall = average, rounded to nearest half band. ✅
  - Task 1 : Task 2 weighting into the paper = 1 : 2. ⚠️ (not on an official page, but
    universally cited). The app grades one task per attempt, so per-attempt this is N/A.
- **Speaking** — 4 criteria, 0–9: Fluency and Coherence, Lexical Resource, Grammatical
  Range and Accuracy, Pronunciation. Equal weight, average to nearest half band. Rated
  on average performance across all parts. ✅
- **Listening / Reading** — NO single official raw→band table; ielts.org publishes only
  partial spot values and says it "varies by test version" (❌ full table). GT Reading
  needs more correct for the same band than Academic. Overall test band = average of the
  four skills, .25→round up to next half, .75→round up to next whole.
- **Verdict:** app's IELTS writing/speaking criteria and `average_half` overall MATCH.
  L/R stepped estimate is acceptable (no official table exists). No change needed beyond
  a review pass.

## TOEFL iBT — app models the LEGACY format; note the 2026 redesign

- ⚠️ **ETS overhauled TOEFL iBT effective 21 Jan 2026**: new task set, speaking rescaled
  0–4→0–5, headline scale now 1–6 (CEFR-aligned) replacing 0–120/0–30. The app's task
  types (independent / integrated speaking; integrated + academic-discussion writing) are
  the LEGACY format. Matching the *current* 2026 test = a separate full redesign, OUT OF
  SCOPE here. Decision: keep the app on the legacy TOEFL rubric.
- **Legacy Writing** — holistic 0–5 per task (Integrated Writing; Writing for an Academic
  Discussion). App uses analytic strands Development / Organization / Language Use (0–5),
  a reasonable decomposition of the legacy descriptors. Keep (defensible) — the legacy
  Independent descriptor itself references development/organization/language use. ✅-ish
- **Legacy Speaking** — 0–4 across **Delivery, Language Use, Topic Development** (official
  ETS dimension names). App matches these exactly (+ the audio Pronunciation criterion the
  app adds for its heatmap). ✅
- **Reading / Listening** — no public raw→scaled table (ETS uses IRT equating). App's
  stepped `toefl_30` estimate is acceptable. Current-format 1–6↔CEFR↔0–30 mapping table
  exists if ever migrating to the new test.
- **Verdict:** TOEFL criteria essentially correct for the legacy format the app models.
  No criteria change; keep. (Flag the 2026 redesign to the user as a future decision.)

---

## DELF / DALF (France Éducation international) — post-Sept-2022 "nouvelles grilles"

Uniform template: criteria grouped in 3 compétences (pragmatique / sociolinguistique /
linguistique), each scored in **4 discrete performance tiers**: `0` (non répondu/
insuffisant) · below target level · at target level · at target level+. The POINT value
of each tier varies by level. Each épreuve /25; total /100; **pass 50/100**; **note
éliminatoire 5/25 per épreuve** (DALF C2: épreuves are /50, éliminatoire 10/50).
"Manque de matière évaluable" (< 50% of required length) → 0 on all criteria.

### Writing (Production écrite) — 5 criteria (identical set every level)
1. **Réalisation de la tâche** (task fulfilment) — pragmatique
2. **Cohérence et cohésion** (coherence & cohesion) — pragmatique
3. **Adéquation sociolinguistique** (sociolinguistic appropriateness) — sociolinguistique
4. **Lexique** (vocabulary range & control) — linguistique
5. **Morphosyntaxe** (grammar/morphosyntax) — linguistique

Per-criterion tier points by level (tiers = [insufficient, below, at-level, at-level+]):
| Level | tier points/criterion | max/criterion | épreuve total |
|---|---|---|---|
| DELF A1 | 0 / 0.5 / 2 / 3 (Exercice 2 grid) | 3 | Ex2 /15 (+ Ex1 /10 holistic) |
| DELF A2 | 0 / 0.5 / 1.5 / 2.5 | 2.5 | /12.5 per exercise (×2 = /25) |
| DELF B1 | 0 / 1 / 3 / 5 | 5 | /25 |
| DELF B2 | 0 / 1 / 3 / 5 | 5 | /25 |
| DALF C1 (essai) | 0 / 0.5 / 1.5 / 2.5 | 2.5 | essai /12.5 (+ synthèse /12.5, diff. criteria) |
| DALF C2 (essai) | 0 / 1 / 3 / 5 | 5 | grid /25 → ×2 = /50 |

### Speaking (Production orale) — task criteria (per part) + linguistic criteria
For the app's single continuous performance, the faithful reduction is 4 criteria:
1. **Réalisation de la tâche** (task fulfilment across the speaking parts) — pragma/socio
2. **Lexique** — linguistique
3. **Morphosyntaxe** — linguistique
4. **Maîtrise du système phonologique** (phonological control) — the AUDIO criterion
Per-level points roughly mirror the writing table (B1/B2/C1: task 4, Lexique 5,
Morpho 4-5, Phono 4-5; official PO grids split "task" per exam part but sum to /25).

### Comprehension écrite / orale
Answer-key ("corrigé") based, each /25, no descriptor grille. Pass logic = the 50/100
overall + 5/25 (or 10/50 at C2) per-épreuve floor. No fixed public raw→mark item table
retrieved; the app's stepped estimate stands, but the CEFR "band" for DELF should be
reported as the exam LEVEL itself (DELF is a per-level pass/fail diploma, not a band).

App exam codes affected: DELF_A1, DELF_A2, DELF_B1, DELF_B2, DALF_C1, DALF_C2.

## DELE (Instituto Cervantes)

Every productive skill marked on **4 ordinal bands, 0–3 points per category** (band 2 =
target CEFR level, band 3 = exceeds, 0–1 below, 0 = blank/off-task). Official marking blends
an analytic scale (60%) + a holistic scale (40%) via two examiners — the app has one AI
grader, so it uses the ANALYTIC categories only (documented simplification). Result is
apto/no-apto: ≥30/50 per grupo (A1–C1); C2 = 3 pruebas, ≥60% each. **DELE reports pass-at-
level, NOT a CEFR band** — so for these exams the "band" is the exam's own level.

⚠️ C1 & C2 were **renewed in 2024** (mediation added; holistic dropped for writing). Use
the 2024 category sets below.

### Writing analytic categories (per level)
| Level | Categories (0–3 each) |
|---|---|
| A1 | *(holistic only — no analytic scale; grade as one overall 0–3)* |
| A2 | Uso de la lengua · Cumplimiento de la tarea |
| B1 | Adecuación al género discursivo y a la tarea · Coherencia · Corrección · Alcance |
| B2 | Adecuación al género discursivo · Coherencia · Corrección · Alcance |
| C1 (2024) | Coherencia · Alcance · Corrección · Cumplimiento de la tarea |
| C2 (2024) | Coherencia · Alcance · Corrección · Cumplimiento de la tarea |

### Speaking analytic categories (per level)
| Level | Categories (0–3 each) |
|---|---|
| A1 | Uso de la lengua · Cumplimiento de la tarea |
| A2 | Uso de la lengua · Cumplimiento de la tarea |
| B1 | Coherencia · Fluidez · Corrección · Alcance |
| B2 | Coherencia · Fluidez · Corrección · Alcance |
| C1 (2024) | Fluidez · Corrección · Alcance · Cumplimiento de la tarea |
| C2 (2024) | Fluidez · Corrección · Alcance · Cumplimiento de la tarea |

Speaking has no separate "pronunciation" category in DELE (pronunciation folds into
Corrección/Fluidez) — but the app keeps an audio-derived pronunciation read for its heatmap
(mark it informational, exclude from the official total, or fold into an app-added criterion).
App exam codes: DELE_A1, DELE_A2, DELE_B1, DELE_B2, DELE_C1, DELE_C2.

## Goethe-Zertifikat (Goethe-Institut)

Schreiben/Sprechen marked on **A–E band steps per criterion** (A=best … E=0 "task not
fulfilled"); only listed steps awarded. Model as a **0–4 per-criterion band** (A=4, B=3,
C=2, D=1, E=0). Each module scored /100, **pass 60**, grade bands: sehr gut 90–100 · gut
80–89 · befriedigend 70–79 · ausreichend 60–69 · nicht bestanden <60. (A1/A2 are combined
exams, not modular; B1–C2 modular.) Criterion labels stay GERMAN (official terms).

### Writing (Schreiben) criteria by level
| Level | Criteria (0–4 each) |
|---|---|
| A1 | Erfüllung der Aufgabenstellung · Kommunikative Gestaltung |
| A2 | Aufgabenerfüllung · Sprache (Kohärenz+Wortschatz+Strukturen) |
| B1 | Erfüllung · Kohärenz · Wortschatz · Strukturen |
| B2 | Aufgabenerfüllung · Kohärenz · Wortschatz · Strukturen |
| C1 | Aufgabenerfüllung · Kohärenz · Wortschatz · Strukturen |
| C2 | Aufgabenerfüllung · Textaufbau · Kohärenz · Wortschatz · Strukturen |

### Speaking (Sprechen) criteria by level
| Level | Criteria (0–4 each) |
|---|---|
| A1 | Erfüllung der Aufgabenstellung und sprachliche Realisierung (single holistic) |
| A2 | Aufgabenerfüllung · Sprache · Aussprache |
| B1 | Erfüllung · Interaktion/Kohärenz · Wortschatz · Strukturen · Aussprache |
| B2 | Aufgabenerfüllung · Kohärenz/Interaktion · Wortschatz · Strukturen · Aussprache |
| C1 | Aufgabenerfüllung · Kohärenz · Wortschatz · Strukturen · Aussprache |
| C2 | Erfüllung · Kohärenz · Wortschatz · Strukturen · Aussprache/Intonation |

Aussprache IS an official Goethe speaking criterion → maps to the app's audio criterion.
Lesen/Hören: raw items scaled to /100, pass 60 (grade bands as above) — report as
pass-at-level %, not a CEFR band. App exam codes: GOETHE_A1..C2.

⚠️ B2/C1 exact per-criterion point maxima weren't primary-sourced (criteria names are
confirmed; the 0–4 band model is a faithful unification for the AI grader).

## Cambridge English (KET/PET/FCE/CAE/CPE)

One CEFR-linked master scale; each exam's 0–5 band = target level ±1 (band 5 = one level
above, band 3 = at level, band 1 = one below). Each subscale 0–5, **summed**. Reading/
Listening → Cambridge Scale via IRT (no fixed table); report the Cambridge Scale + grade.
The app's current single CAMBRIDGE rubric is correct for B1/B2 but WRONG at A2 Key and C1/C2.

### Writing subscales by level
| Exam (level) | Subscales (0–5 each) | total |
|---|---|---|
| KET (A2 Key) | Content · Organisation · Language *(NO Communicative Achievement)* | /15 |
| PET (B1) | Content · Communicative Achievement · Organisation · Language | /20 |
| FCE (B2) | Content · Communicative Achievement · Organisation · Language | /20 |
| CAE (C1) | Content · Communicative Achievement · Organisation · Language | /20 |
| CPE (C2) | Content · Communicative Achievement · Organisation · Language | /20 |

### Speaking subscales by level
| Exam (level) | Subscales (0–5 each) | total |
|---|---|---|
| KET (A2 Key) | Grammar and Vocabulary · Pronunciation · Interactive Communication *(NO Discourse Mgmt)* | /15 |
| PET (B1) | Grammar and Vocabulary · Discourse Management · Pronunciation · Interactive Communication | /20 |
| FCE (B2) | Grammar and Vocabulary · Discourse Management · Pronunciation · Interactive Communication | /20 |
| CAE (C1) | **Grammatical Resource · Lexical Resource** · Discourse Management · Pronunciation · Interactive Communication | /25 |
| CPE (C2) | **Grammatical Resource · Lexical Resource** · Discourse Management · Pronunciation · Interactive Communication | /25 |

Grade boundaries (Cambridge Scale, pass = Grade C): KET 120 · PET 140 · FCE 160 · CAE 180 · CPE 200.
Pronunciation IS a Cambridge speaking subscale → maps to the app's audio criterion.

---

## Implementation decisions (unified rubric model)

1. **Key rubric specs per EXAM CODE** (codes are per-level), not per scale. `writingRubricSpec`/
   `speakingRubricSpec` branch on the code.
2. **Per-criterion band**: `scaleMax` per family (Cambridge 5, IELTS 9, TOEFL wr 5/sp 4,
   DELE 3, DELF 5, Goethe 4). Allow an optional per-criterion `max` override (DELF speaking:
   Lexique 5 vs others 4).
3. **Overall**: `sum` (Cambridge, DELE, DELF, Goethe), `average_half` (IELTS), `average` (TOEFL).
4. **Criterion labels come from the SPEC** (English exam terms for Cambridge/IELTS/TOEFL;
   Spanish/French/German official terms for DELE/DELF/Goethe) — the review UI renders the
   spec label, NOT a UI-localised i18n key, so no i18n churn and non-English exams keep their
   authentic official criterion names. Descriptions in the grader prompt are English.
5. **Examiner identity**: already overridden by `languageProfile(exam).examinerLabel`.
6. **Simplifications documented** (single AI grader, not the official 2-examiner analytic+
   holistic blend): DELE uses analytic categories only (no 40/60 holistic blend); DELF uses
   an integer 0–5 per criterion (not the discrete 0/0.5/1.5/2.5 tier points, uniform across
   levels); Goethe uses 0–4 (A–E) per criterion (not the per-task point scaling to /100);
   TOEFL stays on the LEGACY format the app's task types model (2026 redesign not adopted).
7. **Back-compat**: `bands`/`notes` stay a generic id→value map; the legacy-lift preprocess
   keeps old Cambridge-keyed rows parsing. Old DELE/DELF/Goethe rows (few; exams added
   2026-06/07) were stored under Cambridge ids — they render under whatever ids they hold.
8. **Listening/Reading (Phase 2)**: report in the exam's own terms — Cambridge Scale, IELTS
   band, DELE/DELF/Goethe pass-at-level %, TOEFL scaled — rather than a generic CEFR estimate.
   No official fixed raw→band table exists for most (IRT-equated), so the stepped estimate
   stays but is LABELLED per exam.

