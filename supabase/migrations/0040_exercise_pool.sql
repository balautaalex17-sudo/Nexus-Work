-- 0040 — Personalized exercise pool: shared item bank + per-user serve log.
--
-- Tier 1 of the personalized-pool plan (docs/plans/2026-07-06-003): pre-generated
-- exercises served instantly and selected by per-learner fit. Rows are REUSABLE
-- across users (item-bank semantics, KTD1); repeats are prevented per user by
-- pool_serves, and calibration (Phase E) will ride history.pool_row_id.
-- Purely ADDITIVE (two new tables + one nullable history column). Idempotent.
-- NOT applied live in the build session (Supabase MCP unauthenticated) — apply
-- at handoff, then run supabase/probes/0040_exercise_pool_rls_probe.sql.

create table if not exists public.exercise_pool (
  id uuid primary key default uuid_generate_v4(),
  exam text not null,
  part text not null,
  -- Writing parts are keyed by genre (KTD7); null for every other part.
  genre text,
  exercise jsonb not null,
  title text not null,
  topic_normalized text not null,
  -- Fill-time metadata for fit scoring (all optional — missing terms score 0).
  grammar_focus text[],
  vocab_lemmas text[],
  difficulty text check (difficulty in ('support', 'standard', 'stretch')),
  prompt_version int not null default 1,
  -- null = shared bank row; set = personal (tier-2) row, owner-read only.
  user_id uuid references auth.users(id) on delete cascade,
  serve_count int not null default 0,
  retired_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists exercise_pool_cell_idx
  on public.exercise_pool (exam, part, genre)
  where retired_at is null;

alter table public.exercise_pool enable row level security;

-- Shared rows are readable by any signed-in learner; personal rows only by
-- their owner. NO write policies: every insert/update/delete goes through the
-- service-role admin client (the fill path) — a learner can never write a row.
drop policy if exists "Read shared or own pool rows" on public.exercise_pool;
create policy "Read shared or own pool rows"
  on public.exercise_pool for select
  to authenticated
  using (user_id is null or (select auth.uid()) = user_id);

create table if not exists public.pool_serves (
  user_id uuid not null references auth.users(id) on delete cascade,
  row_id uuid not null references public.exercise_pool(id) on delete cascade,
  served_at timestamptz not null default now(),
  primary key (user_id, row_id)
);

alter table public.pool_serves enable row level security;

-- A learner reads and records only their own serve history. The INSERT runs
-- under the request-scoped client at serve time, so authenticated INSERT of
-- own rows is required (unlike exercise_pool, which is admin-write-only).
-- Deliberately NO update/delete: the serve log is append-only — a learner who
-- could delete their own record would be re-served a paper they already know.
drop policy if exists "Users manage own pool serves" on public.pool_serves;
drop policy if exists "Users read own pool serves" on public.pool_serves;
create policy "Users read own pool serves"
  on public.pool_serves for select
  to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "Users record own pool serves" on public.pool_serves;
create policy "Users record own pool serves"
  on public.pool_serves for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

-- Calibration seam (Phase E writes it; nullable, so nothing changes today).
alter table public.history
  add column if not exists pool_row_id uuid references public.exercise_pool(id) on delete set null;

notify pgrst, 'reload schema';
