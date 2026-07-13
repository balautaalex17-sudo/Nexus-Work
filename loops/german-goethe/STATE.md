<!-- changing state — read & written every run; never moved into SKILL.md. -->

# german-goethe — State Ledger

> The loop's memory. Read at start of every run, written before every stop.
> Skill logic lives in `~/.claude/skills/german-goethe/`; this file only holds
> what changes.

## Budget ledger (hard caps: $3.00 / 5 agents / 15 iterations)

```
spent_usd   : 0.68 (credits probe: 45.7744 -> 46.4504; 24 gens + 24 Sonnet-5 judges + pool metadata)
agents_used : 5 (2 sonnet exemplar authors + opus reviewer =2 CANCELLED by session restart + 1 sonnet reviewer) — AT CAP
iteration   : 8
status      : running — phase 8: sonnet review in flight; opus was killed by the session interrupt, replaced by the sonnet reserve to stay in budget; orchestrator ran the mechanical KTD8 greps inline (all clean). Local npm run build SKIPPED (Alex's dev server holds :3000 / .next — the documented corruption trap); tsc green stands in, Vercel builds on push.
```

## Evidence flags (stamp `yes` ONLY right after the probe that proves it)

```
live_exam_check_verified : yes (pg_get_constraintdef 2026-07-12: GOETHE_A1..C2 in history_exam_check + profiles_target_exam_check)
live_part_check_verified : yes (pg_get_constraintdef 2026-07-12: goethe_* slugs in history_part_check)
bank_seeded              : yes (live count probe 2026-07-12: 6 GOETHE exams x 4 parts, 24 rows, every text cell >=1; ratchet 24/24 gen-ok, judge avg-min 78.5, seed-pool 24 inserted 0 failed)
opus_review_done         : yes (final review done 2026-07-12 — sonnet, opus killed by session restart; 5 findings, 0 ship-breakers, ALL fixed in commit 1d2088c: du->Sie register x12, stripped model-answer excerpts x12, rebuilt listening-matching shape x6, speaking word-order, stale comment; passes 2/3/4 CLEAN)
pushed                   : yes (origin f4656f3; Vercel deploy dpl_DoZNbe7Mm4x56qprx1yWFLkdnyYF READY at that SHA — PROD BUILD PASSED, alias resolved, aliasError null)
```

## Phase ledger

| phase | item | status | notes |
|-------|------|--------|-------|
| 0 | branch feat/german-goethe + scaffold commit | done | commit 82d11bb, verify --phase 0 PASS |
| 1 | language foundation (de profile, voices, genderBucket) | done | commit 7bdcc55, verify --phase 1 PASS (tsc green) |
| 2 | 6 GOETHE_* codes + writing specs + exam-check migration | done | commit a6b8572; 0051 APPLIED live + verified; verify --phase 2 PASS |
| 3 | 6 goethe_* slugs + KTD8 sweep + part-check migration | done | commit 5a9197a; 0052 APPLIED live + verified; verify --phase 3 PASS |
| 4 | Learn content language de (LEARN_LANGUAGES, STOPWORDS_DE) | done | commit 0274ac9, verify --phase 4 PASS |
| 5 | landing + selector (goethe family, i18n seed) | done | commit 0274ac9 (+5a9197a catalog), verify --phase 5 PASS |
| 6 | exemplars (2 sonnet authors -> goetheExemplars.ts) | done | commit 51bb17e, 48/48 keys validated, verify --phase 6 PASS |
| 7 | item-bank seed (gen+judge, bar 78) | done | 24/24 cells banked, $0.68 spent, live-count verified |
| 8 | review + build + push + preview | done | pushed f4656f3 (Vercel prod build PASSED, live); review fixes 1d2088c; redeploying |

## Gate log

| gate | requested | approved | notes |
|------|-----------|----------|-------|
| G1 pre-run | 2026-07-12 | 2026-07-12 | blueprint approved ("continue") |
| G3a exam-check migration 0051 | 2026-07-12 | 2026-07-12 approved | applied via MCP; pg_get_constraintdef confirms GOETHE codes in both checks |
| G3b part-check migration 0052 | 2026-07-12 | 2026-07-12 approved | applied via MCP; pg_get_constraintdef confirms goethe_* slugs |
| G5 bank-seed spend | 2026-07-12 | 2026-07-12 approved | 24 cells, cap $3.00, balance ~$5.23 at approval |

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
