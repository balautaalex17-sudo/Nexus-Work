<!-- changing state — read & written every run; never moved into SKILL.md. -->

# german-goethe — State Ledger

> The loop's memory. Read at start of every run, written before every stop.
> Skill logic lives in `~/.claude/skills/german-goethe/`; this file only holds
> what changes.

## Budget ledger (hard caps: $3.00 / 5 agents / 15 iterations)

```
spent_usd   : 0.00
agents_used : 0
iteration   : 0
status      : scaffolded
```

## Evidence flags (stamp `yes` ONLY right after the probe that proves it)

```
live_exam_check_verified : no
live_part_check_verified : no
bank_seeded              : no
opus_review_done         : no
pushed                   : no
```

## Phase ledger

| phase | item | status | notes |
|-------|------|--------|-------|
| 0 | branch feat/german-goethe + scaffold commit | pending | |
| 1 | language foundation (de profile, voices, genderBucket) | pending | |
| 2 | 6 GOETHE_* codes + writing specs + exam-check migration | pending | gate G3a |
| 3 | 6 goethe_* slugs + KTD8 sweep + part-check migration | pending | gate G3b |
| 4 | Learn content language de (LEARN_LANGUAGES, STOPWORDS_DE) | pending | |
| 5 | landing + selector (goethe family, i18n seed) | pending | |
| 6 | exemplars (2 sonnet authors -> goetheExemplars.ts) | pending | |
| 7 | item-bank seed (gen+judge, bar 78) | pending | gate G5 |
| 8 | opus review + build + push + preview | pending | gate G4 |

## Gate log

| gate | requested | approved | notes |
|------|-----------|----------|-------|
| G1 pre-run | 2026-07-12 | 2026-07-12 | blueprint approved ("continue") |

## Last run

```
timestamp : 2026-07-12 (scaffold only — no iterations yet)
iteration : 0
outcome   : scaffolded
exit code : —
```

## Notes / follow-ups (append-only)

- Deferred by design: German theory notebook entries; German UI locale.
- OpenRouter balance was ~$0.67 at last check — Phase 7 likely needs a top-up
  before gate G5 can be honored within the $3 cap.
