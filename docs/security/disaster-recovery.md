# Disaster Recovery Runbook

Covers what to do when a dependency Nexus Work relies on goes down or data is lost.
Pairs with [secret-rotation.md](secret-rotation.md) and [data-retention.md](data-retention.md).

## Architecture recap (what can fail)

| Layer | Provider | Single point of failure? |
| --- | --- | --- |
| App hosting + builds | Vercel | Yes — no fallback host |
| Database + auth + storage | Supabase (project `sixsfvbsfkokukszmoyt`) | Yes — no fallback DB |
| AI generation/grading/translation | OpenRouter | Yes, but degrades gracefully (see below) |
| Speech (TTS/STT/pronunciation) | Azure AI Speech | Yes, but degrades gracefully (see below) |
| Push notifications | Web Push (VAPID) via Vercel Cron | No — best-effort, app works without it |

## RTO / RPO (current state, free/Hobby tiers)

- **RPO (data loss window): up to 24h.** Supabase free tier has no point-in-time
  recovery — only daily-ish automatic backups on the dashboard. Anything written
  since the last backup is lost if the DB is destroyed.
- **RTO (time to restore service): hours, not minutes.** No rehearsed restore
  procedure exists; this runbook is the first pass at one. A real incident should be
  faster the second time.
- **Upgrading Supabase to Pro** (see [production-launch-roadmap.md](../production-launch-roadmap.md)
  Phase 4) adds PITR and cuts RPO to minutes — do this before real user data
  accumulates that you can't afford to lose 24h of.

## Scenario: Vercel outage or bad deploy

**Symptom:** `examcraft-ai.vercel.app` (or the active preview) 500s, fails to build,
or serves broken content after a deploy.

1. Check [Vercel status](https://www.vercel-status.com/) to rule out a platform-wide
   incident (nothing to do but wait it out).
2. If it's a bad deploy: **Vercel dashboard → Deployments → find the last known-good
   deployment → "Promote to Production"** (or `git revert` the offending commit and
   push — either rolls back instantly, deploys are immutable).
3. Confirm rollback: hit the production domain, run through the smoke-test slice in
   [production-launch-roadmap.md](../production-launch-roadmap.md) Phase 9.
4. Root-cause the bad deploy on a branch before re-attempting; never force-push a fix
   straight to `master` under pressure — the promote/revert already bought you time.

## Scenario: Supabase project down / paused / corrupted

**Symptom:** every page shows the login redirect or a blank page; `getaddrinfo
ENOTFOUND <ref>.supabase.co` in logs (documented free-tier auto-pause behavior);
or `list_projects` shows `INACTIVE`.

1. **Auto-pause (most likely on free tier):** Supabase MCP `restore_project` (or
   dashboard → "Restore"). Takes ~1-2 min (INACTIVE → COMING_UP → ready); DNS
   propagates ~15s after. This is not data loss — it's a free-tier idle pause.
   `middleware.ts` already degrades to a login-redirect (not a hard crash) during
   the outage window, per the documented hardening.
2. **Real corruption/deletion:** restore from the most recent automatic backup via
   the Supabase dashboard → Database → Backups. This is where the 24h RPO applies —
   accept the data-loss window, communicate it if a real tester/user is affected.
3. **After any restore:** re-verify migrations are still all applied
   (`list_migrations` vs. `supabase/migrations/*.sql`, per the Phase 2 pattern in
   the roadmap) and re-run the RLS probes for the tables most likely to matter
   (`exercise_pool`/`pool_serves`, classroom tables) before trusting the restored
   state.
4. Rotate `SUPABASE_SERVICE_ROLE_KEY` if the incident involved any suspicion of
   unauthorized access (see secret-rotation.md).

## Scenario: OpenRouter down or out of credits

**Symptom:** exercise generation fails; the known tell is a near-instant (~50-150ms)
generation failure — that latency signature is a `402`/credit/rate-limit artifact,
not a real validation bug (documented in CLAUDE.md lessons-learned).

1. Check OpenRouter balance/status. Top up credits if it's a balance issue.
2. **The app already degrades**: the item bank (`exercise_pool`) serves
   pre-generated papers independent of live OpenRouter calls for covered
   `{exam, part}` cells — most traffic keeps working even during an OpenRouter
   outage. Only uncovered cells and Learn/Teaching-Mode AI features (translation,
   article leveling, recasts) go fully dark.
3. No user-facing error should be silent: `generateExerciseAction` surfaces a
   generation-failed state rather than hanging — confirm the UI still shows that
   state cleanly during the outage (not a raw crash).
4. Nothing to restore afterward — this is a live-dependency outage, not data loss.

## Scenario: Azure Speech down or quota exhausted

**Symptom:** listening/speaking audio fails to synthesize; TTS/STT/pronunciation
calls error out.

1. Check the Azure Portal for the Speech resource's health + quota usage (F0 free
   tier: 5 TTS hours/mo, limited STT — see Phase 4 in the roadmap for the S0
   upgrade path).
2. **The app already degrades**: listening exercises fall back to transcript-only
   view on any synthesis failure (by design, documented "never do" rule — never
   fall back to the browser Web Speech API). Speaking grading degrades from 4
   criteria to 3 (drops the audio-derived Pronunciation score) when the
   pronunciation-assessment call fails.
3. If quota-exhausted mid-tester-round, either wait for the monthly reset or flip
   the resource tier to Standard S0 (pay-as-you-go, same key/region — a portal
   setting, not a code change).
4. Nothing to restore afterward — live-dependency outage, not data loss.

## Scenario: accidental destructive migration or bad data write

1. **All 48+ migrations to date are additive** (new tables/columns/constraint
   widenings) — there is no destructive migration in the current history, so a code
   rollback should be DB-safe by construction (see Phase 10 of the roadmap). Verify
   this assumption holds for any *new* migration before shipping it: ask "does any
   OLD code path rely on this being reversible?"
2. If a bad write happens (e.g. a buggy admin-client script mutates rows): restore
   the affected table's data from the most recent backup, or hand-write a corrective
   `UPDATE`/`DELETE` scoped as narrowly as possible — always run destructive SQL
   inside a `begin; ... rollback;` probe first to see the row count it would affect
   before committing.

## General incident checklist

1. Identify which layer is failing (use the table at the top — check Vercel status,
   Supabase dashboard, OpenRouter status, Azure Portal, in that order of likelihood).
2. Check `get_runtime_errors` / `get_runtime_logs` (Vercel MCP) for the actual error
   signature before guessing — this repo has a long history of "looks broken but
   isn't" false alarms (stale PWA cache, stale preview alias, SSO redirect) documented
   in CLAUDE.md; rule those out before touching infrastructure.
3. Fix or roll back at the failing layer using the scenario above.
4. Re-run the relevant Phase 7 smoke-test slice from the roadmap to confirm recovery.
5. Write down what happened and the fix in this file (or CLAUDE.md lessons-learned)
   so the next incident is faster.

## Known gaps (tracked in the roadmap, Phase 6.5)

- No automated chaos/resilience testing.
- No formal on-call/paging — this is a solo-dev project; incidents are handled
  whenever noticed (acceptable for the current stage, revisit before real-user scale).
- Supabase free tier has no PITR — upgrade to Pro before this becomes unacceptable.
