-- Phase 1: per-item AI explanations, generated at grading time and stored once
-- on the attempt (the cache). Keyed by item key (gap1, q1, item1, ...).
alter table public.history
  add column if not exists explanations jsonb;
