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

- [ ] Confirm `/dev/perf` stays prod-gated (it's designed to be — 3 independent gates per lessons-learned).
- [ ] Confirm no `active/*` scratch scripts got accidentally tracked (should be gitignored).

## Phase 2 — Database / migrations

10 new migrations on this branch not on master: `0038_study_plans` → `0047_warm_budget_buckets` (0047 = the security demo-budget-bucket fix — already applied live + verified 2026-07-10).

- [ ] Confirm ALL 10 are applied to the **live** Supabase project (same DB backs every branch — check via `list_migrations`). `0047` is confirmed applied.
- [ ] Re-run RLS probes: `0040_exercise_pool_rls_probe.sql`, classroom cross-tenant probes (join_class_by_code, role self-escalation lock, assignment ownership).
- [ ] Verify live `history_exam_check` / `history_part_check` / `profiles_target_exam_check` constraints match every exam code and slug added this branch (IELTS/DELE/DELF/DALF/TOEFL) — this exact class of bug has bitten this project before (constraint silently missing while code assumes it exists).
- [ ] Confirm no destructive/breaking migration touches existing prod rows (all should be additive).

## Phase 3 — Environment variables (Production scope, not just Preview)

- [ ] `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` (+ optional tuning vars)
- [ ] `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`, `OPENROUTER_GENERATION_MODEL`, `OPENROUTER_KEY_CHECK_MODEL`, `OPENROUTER_LANDING_MODEL` (grep to confirm which are actually read)
- [ ] `SUPABASE_SERVICE_ROLE_KEY`
- [ ] Web Push: `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `CRON_SECRET`
- [ ] `NEWSDATA_API_KEY` should be dead — confirm nothing still references it
- [ ] Pool/quota tuning envs (`LEARN_WARM_DAILY_LIMIT`, `DISABLE_LEARN_WARM`, `DISABLE_AI_KEY_CHECK`, `DISABLE_AI_EXPLAIN`, pool admission bar) — confirm prod-appropriate defaults
- [ ] `vercel.json` crons (push dispatch + learn warm) valid for the account's actual plan tier (see Phase 4)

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

**Open — engineering maturity (post-launch; not tester-round blockers):**
- [ ] **#12/#13/#16 Tests** — no test runner at all (unit/integration/e2e/regression/coverage-in-CI). Verification is tsc/build/ad-hoc node-probes. Biggest maturity gap → add a minimal suite (pure-module unit + a few e2e smoke) + a coverage gate.
- [ ] **#24 Disaster-recovery runbook** — none written (mitigations exist: Vercel rollback, Supabase backups, schema-in-git).
- [ ] **#23 RTO/RPO** — undocumented; free-tier = up-to-24h RPO. Supabase Pro (PITR, Phase 4) cuts it to minutes.
- [ ] **#15 Chaos / resilience testing** — none (defer).
- [ ] **#20 Circuit breakers** — no true breaker on OpenRouter/Azure (fallbacks are strong; the quota fail-closed-after-5 is breaker-like). Defer.
- [ ] **#25 Accessibility** — reduced-motion + semantic HTML + 44px targets present; no formal WCAG/axe pass; the landing force-motion regime disables reduced-motion (reconcile).
- [ ] **#26 Architecture diagrams / ADRs** — rich plan docs + CLAUDE.md serve as de-facto ADRs; add one architecture diagram + a lightweight ADR index for the jury.
- [ ] **#17 Code review** — solo dev + AI `/ce-review` (no human PR). Accepted for a competition project; noted.
- [ ] **#14 Load/stress** — `/dev/perf` local simulator exists; not CI, single-laptop. Sufficient for now.

## Phase 7 — Testing pass (pre-merge, on the preview)

**Automated / cheap:**
- [ ] Full `npm run build` + `tsc` + lint on the exact branch tip (repeat right before merge, not just once).
- [ ] `npm run i18n:check` (parity script) clean across en/ro/es/fr.
- [ ] Any `scripts/check-*.mjs` validators (theory, bank, hardcoded-UI) green.

**Manual, by surface (test login `test@nexuswork.app` / `NexusDemo2026!`):**
- [ ] Exam prep core: generate + submit one paper per skill (reading, listening, writing, speaking) on Cambridge + one non-Cambridge exam.
- [ ] Item bank: pool-served exercises load fast and vary across repeats; live-gen fallback works when a cell is empty.
- [ ] Full timed mock flow end to end.
- [ ] Teaching Mode / Learn: feed, tap-to-gloss + save, a real mic "Talk about this" round-trip, review deck.
- [ ] Classroom: create class (teacher), join (student), assign homework, submit, view gradebook + individual paper.
- [ ] Study Plan: commit, tick tasks, verify adherence/streak.
- [ ] Push notifications: subscribe, manually trigger the cron, confirm delivery.
- [ ] Mobile: iOS Safari + Android Chrome — nav, exercise player, speaking mic, PWA install, no overflow.
- [ ] i18n: switch RO/ES/FR/EN, spot-check for raw untranslated keys.
- [ ] Auth edge cases: logout mid-attempt, expired session, account delete.

**Unverified-by-history items to deliberately check:**
- [ ] es-ES / fr-FR listening audio actually synthesizes.
- [ ] A live-mic DELE/DELF/TOEFL speaking turn round-trips against the real recorder codec.
- [ ] Pronunciation assessment doesn't silently degrade on every call.

## Phase 8 — Hand off to a tester + fix loop

- [ ] Decide the tester's entry point: the branch's Vercel preview URL directly, or a dedicated subdomain alias (see Phase 5).
- [ ] If the tester is external/non-technical, turn on Vercel Deployment Protection (Pro feature, Phase 4) so the preview isn't publicly crawlable — or share via the existing `get_access_to_vercel_url` share-link mechanism if it's SSO-gated already.
- [ ] Give the tester either the shared `test@nexuswork.app` account or a fresh dedicated account (cleaner if you want to see their own real progress/history without cross-contaminating the demo account).
- [ ] Set up a lightweight feedback channel (a shared doc, a running list, whatever's fastest — doesn't need tooling).
- [ ] Fix-iterate loop: tester reports an issue → triage severity → fix on `feat/item-bank` (or a short-lived sub-branch off it) → push → confirm on preview → tester re-verifies → repeat.
- [ ] Set an explicit exit condition for this loop (e.g. "no new blocking issues for 2 days" or a fixed number of test sessions) so it doesn't run indefinitely and delay the prod push.

## Phase 9 — Merge + deploy

- [ ] Final `git diff master...feat/item-bank --stat` re-check right before merge.
- [ ] Merge to `master` — needs explicit sign-off given blast radius.
- [ ] Confirm the **production** Vercel deployment builds green (prod-scoped env vars only bite here).
- [ ] Post-deploy smoke test directly on the production domain (not preview) — repeat a thin slice of Phase 7's manual checks.
- [ ] Watch runtime logs/errors on production for the first hour after go-live.

## Phase 10 — Rollback plan

- [ ] Note the pre-merge `master` SHA before merging, so a bad prod push can `git revert` or redeploy the prior SHA instantly via Vercel.
- [ ] Since migrations are additive (Phase 2), a code rollback should be DB-safe — but confirm no new migration is relied upon by OLD code paths in a way that would break if code reverts but DB doesn't.

---

*Generated 2026-07-10, updated same day with subscriptions/security/domain/tester phases, then again with the completed security audit (Phase 6 ✅) + the 25-item production-readiness backlog (Phase 6.5). Update checkboxes in place as items are verified — this file is the source of truth for launch readiness.*
