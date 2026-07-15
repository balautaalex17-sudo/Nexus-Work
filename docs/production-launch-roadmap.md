# Production Launch Roadmap — `feat/item-bank` → `master`

Context: `master` → `examcraft-ai.vercel.app` (prod). `feat/item-bank` is the final version — ship everything on this branch, no cherry-picking. 209 commits / 306 files / +31k -3.7k lines ahead of master.

## Phase 0 — Housekeeping ✅ DONE 2026-07-10

- [x] Resolved the 5 previously-uncommitted landing files (Alex's IDE settled them).
- [x] Untracked stray `tsconfig.tsbuildinfo`, added to `.gitignore`.
- [x] `npm run build` — green.
- [x] `npm run lint` — clean (only pre-existing unused-var/hook-dep warnings, no errors).
- [x] `npx tsc --noEmit` — clean.

## Phase 1 — Decide scope ✅ RESOLVED 2026-07-10

**Decision: `feat/item-bank` is the final version — ship everything on this branch, no cherry-picking.**

- [x] Confirm `/dev/perf` stays prod-gated — verified: `NODE_ENV==="production"` → `notFound()`, plus account-locked to `test@nexuswork.app` via `getClaims()`.
- [x] Confirm no `active/*` scratch scripts got accidentally tracked — `git ls-files active/` returns empty; `active/` is in `.gitignore`.

## Phase 2 — Database / migrations ✅ DONE 2026-07-11

All 48 local migration files (`0001`→`0048`) confirmed applied to the **live** Supabase project (`sixsfvbsfkokukszmoyt`) via `list_migrations` — count and names match exactly (sequential filenames pre-0011, timestamp versions after, per the documented convention).

- [x] All local migrations applied live (48/48).
- [x] Re-ran `0040_exercise_pool_rls_probe.sql` live (rolled-back tx): **P1-P7 all PASS** — shared rows readable by any signed-in user, cross-user personal rows invisible, direct `authenticated` INSERT denied, `pool_serves` cross-user-invisible + append-only (survives self-DELETE).
- [x] Ran classroom cross-tenant spot-probes live (rolled-back tx): role self-escalation via direct `UPDATE profiles SET role='teacher'` → **denied by RLS**; direct student `INSERT` into `class_members` (bypassing `join_class_by_code`) → **denied by RLS**.
- [x] Verified live `history_exam_check` (20 codes: KET/PET/FCE/CAE/CPE/IELTS_A/IELTS_GT/DELE_A1-C2/DELF_A1-B2/DALF_C1-C2/TOEFL), `history_part_check` (all Cambridge + IELTS + DELE + DELF + TOEFL slugs), `profiles_target_exam_check` — all three match the code's exam/slug set exactly, no missing entries.
- [x] Confirmed no destructive migration — all 48 are additive (new tables/columns/constraint-widenings), consistent with the project's stated migration discipline.
- [x] Ran `get_advisors(security)` — no new/unexpected findings. All `SECURITY DEFINER` "callable by anon/authenticated" warnings are intentional (RLS-policy helper functions + rate-limited public RPCs like `join_class_by_code`/`become_teacher`). 6 policy-less-but-RLS-enabled tables (`api_usage`, `audit_log`, `auth_rate_limit`, `pool_refill_locks`, `warm_budget`, `warm_locks`) are service-role-only by design = deny-all-to-clients = correct. `teacher_student_card` SECURITY DEFINER view is the documented column-scoped design. **Two items carried to Phase 6.5 as new backlog:** public-bucket listing WARN (3 buckets), leaked-password-protection disabled (Auth dashboard setting, not SQL-fixable).

## Phase 3 — Environment variables (Production scope, not just Preview) — 🟡 MOSTLY VERIFIED 2026-07-11

**Verification method:** the Vercel MCP has no env-var-read tool (only the REST API + a user token can read values, per prior sessions — no token available here). Instead verified **indirectly and more convincingly** via production runtime data:

- [x] **Grepped the full env-var surface** (`grep -rohE "process\.env\.[A-Z_]+" src/` + `env.ts`'s `requireEnv` literals) — complete list below. `NEXT_PUBLIC_SUPABASE_ANON_KEY` is read via `requireEnv("...")` in [env.ts](../src/lib/env.ts), not a raw `process.env.` access, so the naive grep misses it — confirmed present by reading the file directly.
- [x] **`NEWSDATA_API_KEY` confirmed dead** — zero references anywhere in `src/`.
- [x] **Checked production runtime ERRORS (`get_runtime_errors`, last 24h)**: 6 error groups, **none are missing/broken-env-var signatures**. All are known pre-existing self-healing flakes already documented in CLAUDE.md lessons-learned (AI malformed-JSON parse retries, `levelArticleBody LEVEL_FAILED` transient, normal expired-refresh-token churn) or a benign Node deprecation warning. This is strong positive evidence: `OPENROUTER_API_KEY` is working (the `/learn` AI flows executed, just occasionally returned malformed JSON — a known model flake, not an auth/key failure), and **`/api/push/dispatch` cron ACTUALLY RAN** (a request reached the route and logged from inside its handler) — which only happens if `CRON_SECRET` is set correctly (the route fails closed on a missing/wrong secret per the Phase 6 hardening).
- [x] Confirmed `vercel.json` crons: two entries (`/api/push/dispatch`, `/api/learn/warm`), both **daily** schedules — correct for a Hobby-tier account cap (an hourly cron would silently reject the whole deploy, a documented past incident); no change needed regardless of Phase 4's tier decision since daily also works on Pro.

**Full list of env vars the app reads** (for Alex to spot-check against the Vercel dashboard, Production scope, before the tester round):

| Required (app breaks without it) | Optional / tuning (has a code default) |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `OPENROUTER_MODEL`, `OPENROUTER_GENERATION_MODEL`, `OPENROUTER_KEY_CHECK_MODEL`, `OPENROUTER_LANDING_MODEL`, `OPENROUTER_MAX_TOKENS`, `OPENROUTER_REFERER` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `AZURE_SPEECH_CONCURRENCY`, `AZURE_SPEECH_TTS_FORMAT`, `AZURE_STT_LANG`, `AZURE_VOICE_*` (6 vars — narrator/male/female/best pairs/lang) |
| `SUPABASE_SERVICE_ROLE_KEY` | `SPEAKING_IMAGE_MODEL`, `SPEAKING_PRONUNCIATION_MODEL`, `SPEAKING_PEER_VOICE`, `SPEAKING_VOICE_ES_*`/`FR_*`/`US_*` |
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | every `AI_*_TIMEOUT_MS` (11 vars, per-feature generation/grading timeouts) |
| `OPENROUTER_API_KEY` | `DISABLE_AI_CLASSIFY`, `DISABLE_AI_EXPLAIN`, `DISABLE_AI_KEY_CHECK`, `DISABLE_LEARN_WARM`, `POOL_DISABLED`, `POOL_REVISE_DISABLED` |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | `AI_DAILY_LIMIT`, `AUTH_RATE_LIMIT_PER_MINUTE`, `AUTH_RATE_LIMIT_PER_HOUR`, `AUTH_RATE_LIMIT_SALT` |
| `CRON_SECRET` | `LEARN_WARM_DAILY_LIMIT`, `LANDING_DEMO_DAILY_LIMIT`, `POOL_ADMISSION_BAR`, `POOL_DEPTH`, `POOL_JUDGE_MODEL` |
| | `SPEECH_TTS_MAX_CHARS`, `LISTENING_GENERATION_TIMEOUT_MS` |

**Still open (needs Alex — dashboard-only, not verifiable without a Vercel token):**
- [ ] Spot-check each **required** var above is actually scoped to **Production** (not Preview-only) in the Vercel dashboard — this exact class of bug bit the project before (`OPENROUTER_MODEL` was `sensitive`-type on prod and silently unreadable, absent on preview entirely, 2026-06-19 lessons-learned). The runtime-error evidence above only proves preview/whatever-deployed-recently is working; it does NOT prove Production scope specifically since `master` hasn't been deployed with this branch's code yet.
- [ ] Confirm tuning-env defaults (`POOL_ADMISSION_BAR`, `LEARN_WARM_DAILY_LIMIT`, `AI_DAILY_LIMIT`, etc.) are intentionally set (or intentionally left at code defaults) for real-user traffic, not left at a debugging value from ratchet/seeding sessions.

## Phase 4 — Infrastructure & subscription tiers ⏸️ DEFERRED until right before prod push (not needed for tester round)

Current state (from lessons-learned): Supabase free tier (auto-pauses after ~1 week idle), Vercel likely Hobby (cron capped at daily, no deployment password protection), Azure Speech F0 free tier (5 audio hrs/mo TTS, small STT allowance), OpenRouter pay-as-you-go credits, Higgsfield credits (asset generation only, not a runtime dependency).

- [ ] **Supabase → Pro ($25/mo)**: required for real users. Free tier auto-pauses on inactivity (already caused a "blank page" incident) and has no daily backups/PITR. Pro removes the pause, adds backups, more DB/storage/bandwidth headroom.
- [ ] **Vercel → Pro ($20/mo per seat)**: two forced reasons, not just nice-to-have — (1) Hobby's ToS restricts it to personal/non-commercial use, and this becomes a real product once a tester/public uses it; (2) Hobby caps cron jobs at once/day, which already silently rejected a deploy once (documented). Pro also unlocks Deployment Protection (password-gate a preview for a tester) and faster/more concurrent builds.
- [ ] **Azure Speech → check usage against F0 free-tier caps** (5 TTS hours/mo, limited STT). If a tester's real usage will exceed that, switch the resource to Standard S0 (pay-as-you-go, same key/region, just a tier flip in the Azure portal) — do this proactively so audio doesn't start failing silently mid-test.
- [ ] **OpenRouter**: no subscription, just keep the balance topped up (current app cost per generation is small per the ratchet-run cost data) — consider auto-recharge if available so a tester session never hits a `402 out of credits` mid-flow (documented: an instant gen-fail with near-zero latency IS this, not a bug).
- [ ] **Domain purchase** (see Phase 5) has its own annual cost (~$10-15/yr for a `.com`-class domain), separate from the above.
- [ ] Total recurring floor once upgraded: ~$45+/mo (Supabase Pro + Vercel Pro) + variable OpenRouter/Azure usage + ~$1/mo amortized domain.

## Phase 5 — Domain purchase & DNS

- [ ] Buy a real domain (Namecheap, Cloudflare Registrar, or similar) — currently the app only has the Vercel-assigned `examcraft-ai.vercel.app` subdomain.
- [ ] Add it as a custom domain in the Vercel project (Project Settings → Domains), point DNS per Vercel's instructions (usually an A/ALIAS + CNAME).
- [ ] Confirm SSL auto-provisions (Vercel handles this automatically once DNS verifies).
- [ ] Decide whether the new domain points at `master` (production) only, or whether a subdomain (e.g. `test.yourdomain.com`) should alias the tester preview instead — cleaner than sharing a raw `*.vercel.app` preview URL.
- [ ] Update any hardcoded references to `examcraft-ai.vercel.app` in code/docs/CLAUDE.md once the new domain is live (should be none in application code, but check env-derived base URLs).

## Phase 6 — Security review ✅ DONE 2026-07-10

Audited via the `vibe-security` skill (comprehensive 8-section checklist, run by a Fable agent) + live Supabase-MCP probes. **Verdict: 🟢 STRONG — 0 Critical / 0 High.** Full 25-item production-readiness matrix in Phase 6.5.

Completed:
- [x] Full security audit run → 🟢 STRONG, no Critical/High. Two LOW hardening findings found + fixed.
- [x] No secrets committed; `.env.local` gitignored; only legit `NEXT_PUBLIC_` vars; `SUPABASE_SERVICE_ROLE_KEY` is `server-only`, never reaches the browser (verified).
- [x] RLS re-verified **LIVE** on every table: all 25 public tables RLS-enabled; the 5 policy-less tables (`api_usage`, `auth_rate_limit`, `warm_budget`, `warm_locks`, `pool_refill_locks`) are service-role-only via SECURITY DEFINER RPCs = deny-all-to-clients = correct. Classroom cross-tenant confirmed: role self-escalation locked (`role = current_profile_role()`, `become_teacher()` sole flip path), `class_members` has no student INSERT (join only via rate-limited `join_class_by_code`), `pool_serves` split SELECT+INSERT (append-only, no self-DELETE), all security-definer helpers pin `search_path` — via `pg_policy` / `pg_proc.proconfig` / `pg_get_constraintdef`.
- [x] Cron routes (`/api/push/dispatch`, `/api/learn/warm`) now **fail closed** on a missing `CRON_SECRET` (were open when the env var was unset — both are in middleware `publicPrefixes`). Fixed this session.
- [x] `npm audit`: 0 Critical / 0 High. `npm audit fix` (no `--force`) cleared the dev-only `js-yaml` advisory via a safe Next patch (15.5.18→15.5.20). 2 remaining `postcss` moderates are bundled inside `next/node_modules/postcss`, `--force`-only (downgrades to next@9.3.3) → left alone; build-time-only, non-runtime.
- [x] CSP + security headers: audit found no gaps; every cross-origin asset source covered. (One small add still open — HSTS, see 6.5.)
- [x] Account deletion verified LIVE: all 14 user-scoped tables have `ON DELETE CASCADE` to `auth.users` → `deleteUser()` wipes all user data, zero orphans. GDPR `exportDataAction` + `signOutEverywhereAction` exist.

**Fixes applied this session (working tree — 11 files, pending commit to `feat/item-bank`):**
1. Cron routes fail-closed on missing `CRON_SECRET`.
2. Login `next` redirect rejects `/\`, `\`, `//`, `://` (open-redirect hardening).
3. Push dispatch subscriber query bounded `.limit(1000)`.
4. `consumeAiQuota` fails **closed** after 5 consecutive quota-check failures (was always fail-open).
5. Migration `0047` isolates the public landing-demo AI spend in a separate `landing_demo` budget bucket (applied live + verified).
6. `speaking.ts turnSchema.mimeType` allowlisted (matched sibling `assessSchema`).
7. `practice.ts` collision check: interpolated PostgREST `.or()` → two parameterized `.eq()` probes.

> **CORRECTION to the old Phase-6 note:** `consumeAiQuota()` is **NOT** a no-op stub. It is a real per-user daily limiter (`consume_ai_quota` RPC, 50/day, atomic upsert-increment, migration 0041) and now fails closed after sustained check failures. The prior "no-op stub" flag is obsolete.

## Phase 6.5 — Production-readiness backlog (25-item audit, 2026-07-10)

Full checklist verdict. **Security items 1-11 & 21 are STRONG; the only real security gap is #11 (audit trail). Everything else `[ ]` is engineering maturity — not a vulnerability — and belongs post-tester-round.**

**✅ Solid, no action:** input sanitization/injection (1), authN/authZ/roles (2), secrets isolation (4), rate limiting (6), multi-tenancy/isolation (8), PII deletion+export (9), concurrency/races — atomic upsert-increment RPCs (21), error handling/graceful degradation (18), retry/backoff/idempotency (19), caching/invalidation (22).

**Security hardening — fixed 2026-07-10:**
- [x] **#11 Audit trail / tamper-evident logging** — added append-only `audit_log` table (migration `0048`, applied live + verified: RLS deny-all, BEFORE UPDATE/DELETE triggers block mutation even for `service_role` — probed `update_blocked=t delete_blocked=t`, `actor_id` has NO FK so rows survive account deletion). Write-helper `src/lib/security/auditLog.ts` (`logAuditEvent`, fire-and-forget, never throws). Wired into: account deletion (`account.delete`), role elevation (`role.become_teacher`), and teacher cross-tenant reads (`teacher.view_student_paper`, `teacher.view_submission`).
- [x] **#5 HSTS header** — `Strict-Transport-Security: max-age=63072000; includeSubDomains` added to `next.config.js` `securityHeaders`.
- [x] **#7 Dependency scanning in CI** — `.github/dependabot.yml` (weekly npm + github-actions, minor/patch grouped).
- [x] **#4 Secret rotation** — policy doc `docs/security/secret-rotation.md` (cadence + procedure). *Actual key rotation is a user action in the Vercel dashboard.*
- [x] **#9 Retention policy** — policy doc `docs/security/data-retention.md`. *Auto-purge of inactive-account data still NOT implemented (backlog).*

**Still open — needs you (not code):**
- [ ] **#3 Session/JWT** — verify Supabase Auth access-token TTL (~1h) + refresh-token rotation in the dashboard (not readable via SQL).
- [ ] **#10 GDPR legal (app handles EU minors' PII; HIPAA = N/A)** — erasure + portability done in code, but **privacy policy, consent flow, and minors' parental-consent handling are missing**. Legal/process, required before public (not tester) launch.
- [ ] **Leaked-password protection disabled** (found 2026-07-11 via `get_advisors`; **re-confirmed still disabled in the 2026-07-11 follow-up pass**) — one-click toggle in Supabase Dashboard → Authentication → Policies → "Leaked password protection" (checks against HaveIBeenPwned on signup/password-change). Not settable via SQL/MCP — needs Alex in the dashboard.

**New backlog items (found 2026-07-11 via `get_advisors`, low severity):**
- [x] **Public bucket listing — FIXED 2026-07-11** (migration `0049_lock_bucket_listing.sql`, applied live). Dropped the three broad SELECT policies (`leveled_content_public_read`, `listening_audio_public_read`, `speaking_media_public_read`) on `storage.objects`. Safe because: all three buckets are `public=true`, so object URLs serve via `/object/public/...` which never consults RLS; grep confirms zero `getPublicUrl`/`.list()`/`createSignedUrl` calls in `src/` (all reads are content-hash public-URL strings, all writes go through the service-role client). Verified: same object URLs return 200 before/after; `set local role anon|authenticated` → `select count(*) from storage.objects` on the three buckets = **0 rows** (enumeration dead). Private `speaking-recordings` owner-scoped policies untouched.
- [x] **4 unindexed foreign keys — FIXED 2026-07-11** (migration `0050_perf_fk_indexes_and_rls_initplan.sql`, applied live). Added covering indexes on `assignments.custom_test_id`, `exercise_pool.user_id`, `history.pool_row_id`, `pool_serves.row_id`.
- [x] **`auth_rls_initplan` on `listening_audio`/`speaking_media` — FIXED 2026-07-11** (same migration). Wrapped `auth.role()` in `(select auth.role())` in both service-only RLS policies so it's evaluated once per query instead of once per row. Re-ran `get_advisors(performance)` — both warnings gone, no new findings. The `multiple_permissive_policies` warnings remain (intentional classroom OR-combined design, already triaged) and the new + pre-existing indexes show as "unused" (expected — no production traffic yet).

**Security follow-up pass 2026-07-11 (post-audit re-scan):**
- [x] **New-surface re-scan since the 2026-07-10 audit** — `git diff --stat 4aad6ae..HEAD` over `src/actions`, `src/app/api`, `src/lib`, `src/middleware.ts`, `supabase/`, `next.config.js` is **empty**: every post-audit commit is landing/mobile UI only (LearnShowcase teaser, pinch-zoom/nav fixes). No new server actions, routes, migrations, or policy changes → no new attack surface since the audit.
- [x] **`get_advisors(security)` re-run** — only remaining items: the 3 bucket-listing WARNs (fixed above), leaked-password (dashboard-only, above), and the already-triaged-intentional set (SECURITY DEFINER RLS-helper functions callable by anon/authenticated, the column-scoped `teacher_student_card` view, the 6 policy-less service-role-only tables). No new findings.
- [x] **`get_advisors(performance)` reviewed** — INFO/WARN only, no security impact: 4 unindexed FKs on newer tables (`assignments.custom_test_id`, `exercise_pool.user_id`, `history.pool_row_id`, `pool_serves.row_id` — perf backlog, add covering indexes if those joins ever surface in slow queries), `auth_rls_initplan` on the 2 audio-meta tables, and multiple-permissive-policy WARNs inherent to the classroom OR-combined policy design (intentional).
- [ ] Vercel runtime-log re-check skipped this pass — the Vercel MCP was unauthenticated in the session; Phase 3's 2026-07-11 runtime-error review already covered the prior 24h.

**Open — engineering maturity (post-launch; not tester-round blockers):**
- [x] **#12/#13/#16 Tests — STARTED 2026-07-11.** Added `vitest` (devDependency, zero config beyond a path-alias resolver) + `npm test`, plus `.github/workflows/ci.yml` running tsc + lint + tests + i18n-parity + theory-check on every push/PR (no `npm run build` in CI — that needs `NEXT_PUBLIC_*` secrets not configured there, a documented past footgun). 35 unit tests across 6 pure `src/lib/` modules (`srs`, `ieltsBands`/`toeflScores`, `readiness`, `reviewQueue`, `rank`, `validators`/`scoreExercise`) — the same modules the CLAUDE.md history describes verifying via ad hoc node-probes, now as a real, re-runnable suite. **Still open:** this is a start, not full coverage — no component/integration/e2e tests, no coverage gate/threshold. Expanding further (which modules, how much) is a scoped decision better made with Alex than assumed.
- [x] **#24 Disaster-recovery runbook — WRITTEN 2026-07-11** ([docs/security/disaster-recovery.md](security/disaster-recovery.md)). Covers RTO/RPO for the current free/Hobby tiers, per-dependency outage scenarios (Vercel, Supabase, OpenRouter, Azure Speech) with concrete recovery steps grounded in the app's actual documented degrade-gracefully behavior, and a bad-migration scenario. *Not yet rehearsed against a real incident.*
- [x] **#23 RTO/RPO — DOCUMENTED 2026-07-11** (same file, top section): RPO up to 24h on free tier (no PITR), RTO "hours, not minutes" (no rehearsed restore). Confirms Supabase Pro (Phase 4) is the fix.
- [ ] **#15 Chaos / resilience testing** — none (defer).
- [ ] **#20 Circuit breakers** — no true breaker on OpenRouter/Azure (fallbacks are strong; the quota fail-closed-after-5 is breaker-like). Defer.
- [x] **#25 Accessibility — automated axe pass run + fixed 2026-07-11.** Headless-Chrome + `axe-core` (injected via CDP `Runtime.evaluate`, bypasses page CSP) against 11 key authenticated + public routes. Started at 23 violations, ended at 12 — 11 of the 12 remaining are the SAME known, deliberate tradeoff (see below); the 12th (a diagnostics-page `.eyebrow` contrast flag) did not reproduce on 2 direct isolated re-checks and is treated as a probe-timing artifact, not a real bug. **Fixed (real issues, all mechanical color-darkening or heading-level corrections, hue-preserving so no visual redesign):** (1) the app-wide `--secondary` (clay accent, used by `.eyebrow`/labels/loading text everywhere) and `--muted-foreground` design tokens both failed WCAG AA text contrast (2.85:1 and 4.41:1 vs the required 4.5:1) — darkened both plus ~150 literal-hex duplicates of the same colors scattered across components (`#C18C5D`→`#8F5E35`, `#78786C`→`#676256`, `#A6A192`/`#DED8CF`/`#C9C2B4`→`#6E6A5B`), plus one context-specific override (`AccountDataControls.tsx`'s delete-account panel sits on a "sand"-toned card where even the fixed color still failed, so it got its own darker `#5A5648`). (2) 3 heading-order violations (an `h1`→`h3` skip on `/mock`, an `h1`→`h3` skip on `/learn`'s hero/story cards, an `h1`→`h4` skip in the Learn sidebar's "Most read" list) — all fixed by promoting to the correct adjacent level, no markup restructuring. **Left alone, flagged for a decision:** `meta-viewport`'s `user-scalable=no` (WCAG 1.4.4 Resize Text) — this is an INTENTIONAL 2026-07-11 mobile-fit decision (`src/app/layout.tsx`, commented "native-app feel"), not an oversight; reverting it risks reintroducing the pinch-zoom overflow bug it was added to fix. Needs Alex to pick a side (keep the native-app lock and accept the WCAG flag, or unlock zoom and accept the tradeoff it was fixing) rather than a unilateral revert. No component-level a11y issues found (labels, focus rings, alt text, ARIA landmarks all looked correct in the sampled routes) — this was purely a color-token + heading-structure sweep, not a full WCAG audit (no screen-reader pass, no keyboard-nav pass).
- [x] **#26 Architecture diagrams / ADRs — WRITTEN 2026-07-11** ([docs/architecture.md](../docs/architecture.md)). One system diagram (ASCII, no external dep) + an 8-entry ADR index covering the load-bearing decisions (server actions not API routes, single `history` table, exam/language registry, item bank, content-hash media caching, RLS-as-sole-authz, pure-module/`"use server"` split, Teaching Mode isolation), each pointing at the full CLAUDE.md reasoning it's condensed from.
- [ ] **#17 Code review** — solo dev + AI `/ce-review` (no human PR). Accepted for a competition project; noted.
- [ ] **#14 Load/stress** — `/dev/perf` local simulator exists; not CI, single-laptop. Sufficient for now.

**GDPR legal docs (#10) — drafted 2026-07-11, needs Alex + legal review before publishing:**
- [x] [docs/security/privacy-policy-draft.md](security/privacy-policy-draft.md) — a factual first draft built from the actual schema/actions (what's collected, where it lives, third-party processors, how export/delete work today). Explicitly flagged as **not publishable as-is**: needs the real controller entity/contact info filled in, and — the load-bearing open item — **a minors' parental-consent decision**, since nothing in the current signup flow collects age or gates under-16 signups. That's a product decision (see the draft's "Open items" section for 3 concrete options), not something to guess and implement silently.

## Phase 7 — Testing pass (pre-merge, on the preview)

**Automated / cheap — ran 2026-07-11 on branch tip:**
- [x] `npx tsc --noEmit` — clean, 0 errors.
- [x] `npm run lint` — 0 errors; 8 pre-existing warnings only (unused-var/hook-dep, same set as Phase 0).
- [x] `npm run i18n:check` — parity OK, 1611 keys across en/ro/es/fr (was 1609; +2 from a fix made this session, see below).
- [x] `npm run theory:check` — OK, 230 entries, all valid, no HTML.
- [x] `node scripts/check-bank.mjs` — OK, 60 items, all structurally valid (not wired to `package.json` scripts but exists and passes).
- [x] `npm run ui:audit` (hardcoded-UI scan) — 11 candidates found across 91 files; investigated all: 1 was a **real gap** (fixed — see below), 1 was a false-positive (JSX logic fragment misdetected as a string), 9 are legitimate content exemptions (proper nouns: "Nexas Work", native language names "Español"/"Français"; exam terminology; phonetic/demo content like "/tek/" and "-ing").
- [x] **Fixed the one real gap**: `src/app/(app)/learn/read/[id]/loading.tsx` had two hardcoded English strings (an `sr-only` status span + the visible "Preparing your story" eyebrow caption) that its sibling `getTranslations("learn")` call was already set up for but not used on. Added `reader.loadingScreenReader` + `reader.preparingCaption` to all 4 locale catalogs, wired both call sites. Re-verified `i18n:check` green after.
- [x] **`npm run build` — GREEN.** Stopped the dev server (PID 11200), `rm -rf .next`, clean production build, 0 errors. Full route manifest generated correctly (all `practice/*`, `mock/*`, `print/*`, dashboard/learn/classroom routes present).

**Automated headless smoke pass — ran 2026-07-11 against the local production build** (`npm start` on `localhost:3000`, real Supabase/OpenRouter/Azure — same backends as preview/prod). Method: zero-dep CDP scripts (`active/prod-smoke.mjs` + `active/prod-smoke2.mjs`, gitignored scratch), reusing this repo's documented native-setter login recipe. 19/20 checks passed automatically:

- [x] **Exam-gen core**: FCE reading part5 (Cambridge) generated real content (5.2KB body, no error banner) and DELE_B1 `dele_reading_matching` (non-Cambridge) also generated cleanly (2.3KB body) — covers "generate on Cambridge + one non-Cambridge exam" from the reading side. *(Writing/listening/speaking generation not exercised in this pass — see below.)*
- [x] **Item bank**: repeated FCE part5 generation twice back-to-back produced **different content both times** — confirms variety across repeats (either pool-served rotation or live-gen both working; can't distinguish which path served it from the UI alone, but functionally correct either way).
- [x] **Timed mock**: `/mock` papers list loads with real content.
- [x] **Teaching Mode / Learn**: feed loads with 23 real article links; opened a real article, clicked a real word (`button.reader-word`), got a real gloss bubble back with **no `undefined` leakage** in the page text — tap-to-gloss confirmed working end-to-end against the live translation pipeline.
- [x] **Classroom**: `/classes` loads without error (deeper create-class/join-by-code/gradebook flow not exercised — needs two real accounts, left for you).
- [x] **Study Plan**: `/dashboard/plan` loads without error (commit/tick flow not exercised — stateful multi-step, left for you).
- [x] **Mistakes hub + Diagnostics**: both load with real content, no error banners.
- [x] **Speaking page load**: `/practice/FCE/speaking_part1` loads cleanly under Chrome's fake-media-device flags (no console exceptions) — confirms the page itself doesn't crash before mic access; does **not** confirm a real recorded-audio round-trip (see below).
- [x] **Push UI**: present on `/learn` (permission-grant flow needs a real browser + real user gesture — can't headlessly test the actual subscribe).
- [x] **i18n**: set the `NEXT_LOCALE` cookie directly (mirrors the app's own cookie-based resolution) → the dashboard heading changed from `"Welcome back. Let's practise."` (en) to `"Bine ai revenit. Hai să exersăm."` (ro) — confirms live locale switching renders real translated content, not raw keys.
- [x] **Auth edge cases**: login (real credentials, real submit) and logout (click + redirect back to `/login`) both confirmed working.
- [ ] **Content-language selector** — my probe checked the wrong page (`/settings`); the control actually lives in the Learn feed itself (`ExploreFeed.tsx`, `aria-label="feed.contentLangAria"`, confirmed present in source) — not a real failure, just a bad test assumption on my part. Not re-tested by clicking it.

**Still needs you (genuinely can't be automated headlessly, or needs real hardware/accounts):**
- [ ] Writing + Speaking generation and full grading round-trips (writing needs a real submitted essay judged by the AI grader; speaking needs a real recorded voice, not a silent fake-device stream — Chrome's fake audio device produces silence, which would only prove the pipe doesn't crash, not that STT/pronunciation actually work on real speech).
- [ ] Full timed mock flow **end to end** (start → answer every skill → submit → see the score report) — the papers list loading is confirmed, the multi-hour interactive flow is not.
- [ ] Classroom two-sided flow: create a class as teacher, join as a second real student account, assign homework, submit, view gradebook — needs two distinct real sessions.
- [ ] Study Plan commit → tick tasks → verify adherence/streak over time — inherently needs multiple days of real use to observe streak behavior.
- [ ] Push notifications: actual subscribe (needs a real browser + user gesture for the permission prompt) → manually trigger `/api/push/dispatch` → confirm delivery on a device.
- [ ] Mobile: real iOS Safari + Android Chrome (PWA install, mic permission, on-device feel) — a desktop headless browser can emulate viewport size but not real touch/mic/install behavior.
- [ ] Account delete — deliberately not exercised (destructive, would delete a real test account's data) — code path already verified live via Phase 6's cascade-FK check; a live click-through needs a throwaway account.

**Unverified-by-history items — still genuinely unverified:**
- [ ] es-ES / fr-FR listening audio actually synthesizes (Azure TTS call with real audio output, not just a page load).
- [ ] A live-mic DELE/DELF/TOEFL speaking turn round-trips against the real recorder codec (needs real recorded speech, not silence).
- [ ] Pronunciation assessment doesn't silently degrade on every call (needs a real speech sample to assess).

## Phase 8 — Hand off to a tester + fix loop

- [ ] Decide the tester's entry point: the branch's Vercel preview URL directly, or a dedicated subdomain alias (see Phase 5).
- [ ] If the tester is external/non-technical, turn on Vercel Deployment Protection (Pro feature, Phase 4) so the preview isn't publicly crawlable — or share via the existing `get_access_to_vercel_url` share-link mechanism if it's SSO-gated already.
- [ ] Give the tester either the shared `test@nexuswork.app` account or a fresh dedicated account (cleaner if you want to see their own real progress/history without cross-contaminating the demo account).
- [ ] Set up a lightweight feedback channel (a shared doc, a running list, whatever's fastest — doesn't need tooling).
- [ ] Fix-iterate loop: tester reports an issue → triage severity → fix on `feat/item-bank` (or a short-lived sub-branch off it) → push → confirm on preview → tester re-verifies → repeat.
- [ ] Set an explicit exit condition for this loop (e.g. "no new blocking issues for 2 days" or a fixed number of test sessions) so it doesn't run indefinitely and delay the prod push.

## Phase 9 — Merge + deploy ✅ DONE 2026-07-11

**Second attempt today.** The first promotion (earlier the same day) was reverted (`7706d51`, "Rolled feat/item-bank onto master by mistake before it had a real production readiness pass") because master's tip at that point was a *revert* commit, not a fast-forward point — a plain `git merge` would have produced a broken hybrid (files the revert touched but no later commit re-touched would have silently stayed reverted). Alex explicitly re-authorized ("push everything to production") after being shown the revert commit and the still-open Phase 7/8 manual-QA gaps.

- [x] Re-checked `git diff master...feat/item-bank --stat` right before merge — confirmed master unmoved since the Phase 10 snapshot (`7706d51` exactly).
- [x] Merged to `master` via a full-tree checkout (`git checkout feat/item-bank -- .` + pruned the 7 stale files feat/item-bank's own history had already deleted) instead of a plain 3-way merge, so the resulting merge commit (`79649f4`, two parents: `7706d51` + `1615478`) is a **provably exact** copy of `feat/item-bank`'s tree (`git diff master feat/item-bank` — empty). Explicit sign-off given per this file's own Phase 9 rule.
- [x] Confirmed the **production** Vercel deployment (`dpl_5eQCegniotGqQMbdZXqEtHMi3EQm`, commit `79649f4`) built **READY** (~2 min build), aliased to `examcraft-ai.vercel.app`.
- [x] Post-deploy smoke test directly on the production domain: `/` → 200 (title "Nexas Work"), `/login` → 200.
- [x] `get_runtime_errors` (production, last 30m post-deploy) — **no runtime errors found.** *(Only the first ~30 minutes checked here — continue watching for the rest of the first hour.)*

## Phase 10 — Rollback plan

- [x] **Pre-merge `master` SHA recorded 2026-07-11: `7706d51500be1a3d5ba52a53807dd84cccd028cd`** — confirmed unmoved right before the actual merge. `master` is now at `79649f4` (merge commit, parents `7706d51` + `1615478`). To roll back: `git revert -m 1 79649f4` (keeps history, reverts to the `7706d51` tree) or re-run today's same "revert to an older tree via a forward commit" pattern, then push — no force-push needed either way.
- [ ] Since migrations are additive (Phase 2), a code rollback should be DB-safe — but confirm no new migration is relied upon by OLD code paths in a way that would break if code reverts but DB doesn't. *(Not yet formally re-checked; the additive-only pattern holds by construction for all 48 migrations per Phase 2, so this is low-risk but not independently verified against every old `master` code path.)*

---

*Generated 2026-07-10, updated same day with subscriptions/security/domain/tester phases, then again with the completed security audit (Phase 6 ✅) + the 25-item production-readiness backlog (Phase 6.5). Update checkboxes in place as items are verified — this file is the source of truth for launch readiness.*
