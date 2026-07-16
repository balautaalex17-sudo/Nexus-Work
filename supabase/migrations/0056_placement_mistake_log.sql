-- Placement sessions stay separate from graded exam history, but use the same
-- per-question mistake-log shape so their wrong answers can enter Review.
-- Existing rows remain null so the app can reconstruct their wrong item IDs
-- once from saved adaptive state; newly answered sessions persist an array.
alter table public.placement_sessions
  add column if not exists mistake_log jsonb;
