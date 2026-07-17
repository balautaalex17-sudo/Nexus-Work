# News reliability implementation report

> Superseded for C1/C2 latency by [news-fast-generation-2026-07-17.md](news-fast-generation-2026-07-17.md). The 11-minute architecture and timings below are retained as the measured historical baseline before the user chose shorter articles for a 5–10 second cold target.

Date: 2026-07-17  
Timezone: `Europe/Bucharest`

## Outcome

The News page now reads stored editions only. A cold article request creates or joins a durable Vercel Workflow job and returns immediately; C1/C2 prose is generated from one shared outline in bounded sections, validated, atomically published, and enriched afterward. A database watchdog converts silent work into a visible failed state with a safe retry.

Production activation is intentionally not included in this workspace change. Project rules require an explicit production-release instruction. The Supabase migration and new route must be released together before the live site has these guarantees.

## Root causes

### C1/C2 never finished

- The reader Server Component synchronously awaited the entire AI pipeline inside one request with a 300-second function limit.
- C1/C2 used a large source prompt and one long structured response. Output could be truncated or structurally invalid, but the client had no persistent job status and kept showing a loader.
- The provider client had no internal deadline and did not reject `finish_reason=length`.
- Whole-article validation/repair could repeat expensive generation, database write errors were not checked in all paths, and the old warm lock expired before long work finished.
- The reproduced C2 run took 312,993 ms inside generation and 314,135 ms overall, then failed validation: 2,368 words exceeded the 2,200 maximum, with four headings and three questions instead of six.

### Daily refresh was missed

Production runtime logs showed Vercel invoking `GET /api/learn/warm` daily at 04:00 and receiving `401`. `CRON_SECRET` was absent, so every scheduled invocation was rejected. Refresh also depended on a request-shaped warm endpoint rather than a persistent edition state with atomic publication.

## Baseline and final timings

| Measurement | Baseline | Final |
|---|---:|---:|
| Cold failing C2 pipeline | 314,135 ms, failed | 83,363 ms total, passed |
| C2 generation through enrichment | 312,993 ms, failed | 81,061 ms, published sample |
| Final cold C1 generation through enrichment | Not reliably terminal | 95,140 ms, published sample |
| Stored News visible in production browser build | Not isolated from cold work | 525 / 580 / 602 ms across three reloads |
| Cold job acknowledgement | Browser request waited for AI | Workflow claim/start only; live timing requires migration activation |

Final C1 stages: News retrieval 2,198 ms, source retrieval 128 ms, outline 6,101 ms, sections 20,408 / 16,819 / 8,247 / 16,638 / 14,921 ms, validation 6,169 ms, optional enrichment 5,836 ms.

Final C2 stages: News retrieval 2,170 ms, source retrieval 129 ms, outline 5,308 ms, sections 7,340 / 7,690 / 17,754 / 6,911 / 12,771 / 15,069 ms, validation 1,264 ms, optional enrichment 6,954 ms.

## Long-article architecture

1. The page reads only the stored row.
2. A missing body atomically claims the idempotent key `article_id:article-v3` and starts a Workflow run.
3. The worker retrieves a capped 12,000-character source context and builds a shared thesis, terminology list, and five-section C1 or six-section C2 outline.
4. Each section has its own output budget and 75-second provider timeout. One measured repair sees the real draft; the Workflow step has one bounded retry with the quality fallback model.
5. The first section is stored as a preview immediately.
6. Deterministic word/structure validation and a language, CEFR, coherence, factuality, and repetition audit run before publication.
7. One RPC atomically writes the validated article and changes the job to `published`.
8. Questions, tags, key points, and vocabulary enrichment run after publication. Failure is recorded but cannot block the article.

The final section receives the measured remaining word budget. This prevents individually acceptable short sections from combining into a 9-minute C1 article.

## Job state, retries, and client updates

- Terminal states are `published` or `failed`; active states are `starting` and `running`.
- Article deadline: 20 minutes. Missing heartbeat: four minutes. The independent Supabase Cron watchdog runs every five minutes.
- Edition deadline: 30 minutes. Missing heartbeat: ten minutes.
- Manual retry is safe, rotates the attempt token, and is capped at two retries. Old attempts cannot publish because atomic publication checks job status, deadline, and attempt token.
- Repeated users join the same job key. A transaction writes the `starting` sentinel before returning, so only one Workflow starts.
- Realtime database updates notify an open reader, with four-second polling as fallback. Publication triggers `router.refresh()`; no manual reload is needed.
- The UI shows real stage names, the first available section, a correlation reference on failure, and an explicit Retry action. It shows no percentage or countdown.

## Daily editions, cache, and publication

- Supabase Cron dispatches at minute 5 during 06:00–10:59 Bucharest time. The hourly window supplies bounded recovery attempts and handles daylight-saving changes without changing the database-wide timezone.
- Edition key: `news-v1:Europe/Bucharest:YYYY-MM-DD`.
- Duplicate scheduler calls claim the same edition transactionally.
- The plan includes common English B1/C1/C2 variants for world, technology, and science, plus up to 15 active-profile cells within a 24-cell cap.
- New rows remain hidden while an edition is building. `publish_news_edition` switches the edition atomically; the last published edition remains the feed fallback.
- Article/cache identity separates generation version, edition, language, CEFR level, length preference, and difficulty preference.
- Start, heartbeat, completion, duration, article count, stage timings, and bounded error records are stored. `news_refresh_health` exposes missed or failed refreshes.

## Successful samples

- C1 correlation `3af45ddf-c500-4308-a0d4-4a3b89bdaa47`: “The Algorithmic Triage: Balancing Efficiency, Surveillance, and the Human Touch in Healthcare”, 1,844 words, 11 minutes, five sections, five questions.
- C2 correlation `886ba1c7-8c33-41d1-a4d1-36859d180dcd`: “The Algorithmic Triage: How Workplace Surveillance and AI Stress-Test the Human Element in Healthcare”, 1,912 words, 11 minutes, six sections, six questions.
- A1/B1 baseline generation also completed: A1 204 words; B1 784 words; 61,005 ms combined.

## Three improvement passes

1. Diagnose: reproduced the 314-second C2 failure and the production scheduler 401; added correlation and stage timing.
2. Implement: added Workflow jobs, Supabase edition/job state, section generation, atomic publication, cache partitions, background enrichment, Realtime/poll refresh, and the real scheduler/watchdog.
3. Stress/refine: added provider terminal-failure tests, tightened long-C1 duration after a live 9-minute miss, made the last section budget-aware, blocked stale refresh responses, and verified desktop/mobile layouts.

UI pass 1 established honest job, preview, failure, and retry states. UI pass 2 verified responsive hierarchy and controls. UI pass 3 added `role=status`, `aria-live`, `aria-busy`, cleanup for subscriptions/timers, and stale-request protection.

## Verification

- `npm test`: 16 files passed, 2 skipped; 147 tests passed, 1 intentional expected failure, 3 skipped.
- Focused News tests: provider timeout, token-limit truncation, invalid JSON, cache partitions, Bucharest edition date, and section assembly all passed.
- `npx tsc --noEmit`: passed.
- `npm run i18n:check`: passed, 1,926 keys match across locales.
- `npm run ui:audit`: passed; only seven pre-existing candidate content strings were reported.
- `npm run build`: passed in 32.3 seconds. Five pre-existing unused-import warnings and one Workflow queue bundler warning remain.
- Chrome production-server verification: desktop 1440×900 and mobile 390×844 passed; cached News appeared in 525–602 ms; rapid Spanish refresh → English/C1 → French/C2 switching ended correctly at French/C2 without a stale overwrite.
- `supabase db push --dry-run`: not executed because the linked project returned 401 and this machine lacks `SUPABASE_DB_PASSWORD`.

## Stress-case behavior

Duplicate schedule and duplicate user requests deduplicate transactionally. Empty sources fail the edition without replacing yesterday. Timeouts, truncated output, malformed JSON, and validation errors use bounded retries then fail visibly. Worker interruption and a closed browser are recovered by persisted Workflow state plus the database watchdog. Cache expiration serves stored data while refreshing. Realtime plus polling covers completion while the page stays open. Attempt tokens prevent an interrupted or stale run from overwriting a newer result.

## Remaining infrastructure limits

1. Apply `supabase/migrations/20260717061821_durable_news_jobs.sql` and deploy this application in one gated production release. Until then, the live site still runs the old implementation.
2. Provide `SUPABASE_DB_PASSWORD` to run the migration dry-run before applying it.
3. After activation, trigger `/api/learn/warm` twice, confirm one Workflow run, inspect `news_refresh_health`, `cron.job_run_details`, and the first `net._http_response`, then run one cold database-backed C1 and C2 browser flow. This final infrastructure smoke test cannot be performed against an unapplied schema.
4. The build warning from `@vercel/queue` is inside the Workflow runtime dependency; the production build succeeds.
