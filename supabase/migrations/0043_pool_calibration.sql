-- 0043 — Pool calibration flags (Instant Item Bank U9).
--
-- history.pool_row_id (added by migration 0040) is the calibration seam: the
-- submit action verifies a learner was genuinely served that row (via
-- pool_serves) before writing it, then a post-response after() callback reads
-- that row's aggregate serve stats (score/max_score across every exam-mode
-- history row it produced) and, on an extreme accuracy outlier, flags it here
-- for a human re-judge.
--
-- A flag is advisory, NOT a retirement: flagged_at/flag_reason record that a
-- row looks miscalibrated (answer key or difficulty), but the row keeps
-- serving normally — retiring is a separate, deliberate action (retireRow).
-- Written ONLY by the service-role admin client (src/lib/pool/store.ts
-- flagPoolRow); exercise_pool has no authenticated write policy, so a learner
-- can never set or clear these columns themselves.
--
-- Purely additive (two nullable columns on an existing table). Idempotent.

alter table public.exercise_pool
  add column if not exists flagged_at timestamptz,
  add column if not exists flag_reason text;

notify pgrst, 'reload schema';
