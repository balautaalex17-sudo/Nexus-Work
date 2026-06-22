-- Phase 5: exam-realism primitives.
-- All additive (create table if not exists / add column if not exists), so
-- production (which never reads these) is unaffected. RLS scopes everything to
-- the owning user, mirroring 0008_custom_drill_sets.sql.

-- ---------------------------------------------------------------------------
-- sessions: refresh-safe live state for a timed mock sitting. The keystone for
-- the timed mock (per-paper and full) and reused by later phases. `definition`
-- holds the ordered papers; `progress` holds generated exercises, per-paper
-- deadlines, and the resulting history ids so a refresh/tab-close resumes.
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam text not null,
  template text not null,
  definition jsonb not null default '{}'::jsonb,
  progress jsonb not null default '{}'::jsonb,
  status text not null default 'in_progress',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists sessions_user_created_idx
  on public.sessions (user_id, created_at desc);

alter table public.sessions enable row level security;

drop policy if exists "Users can view own sessions" on public.sessions;
drop policy if exists "Users can insert own sessions" on public.sessions;
drop policy if exists "Users can update own sessions" on public.sessions;
drop policy if exists "Users can delete own sessions" on public.sessions;

create policy "Users can view own sessions"
  on public.sessions for select
  using ((select auth.uid()) = user_id);

create policy "Users can insert own sessions"
  on public.sessions for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update own sessions"
  on public.sessions for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own sessions"
  on public.sessions for delete
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- custom_tests: a reusable test DEFINITION (specs, not generated content).
-- Launch generates fresh exercises into a sessions row.
-- ---------------------------------------------------------------------------
create table if not exists public.custom_tests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  definition jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists custom_tests_user_created_idx
  on public.custom_tests (user_id, created_at desc);

alter table public.custom_tests enable row level security;

drop policy if exists "Users can view own custom tests" on public.custom_tests;
drop policy if exists "Users can insert own custom tests" on public.custom_tests;
drop policy if exists "Users can update own custom tests" on public.custom_tests;
drop policy if exists "Users can delete own custom tests" on public.custom_tests;

create policy "Users can view own custom tests"
  on public.custom_tests for select
  using ((select auth.uid()) = user_id);

create policy "Users can insert own custom tests"
  on public.custom_tests for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update own custom tests"
  on public.custom_tests for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own custom tests"
  on public.custom_tests for delete
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Pacing trainer: per-part wall-clock elapsed seconds, captured at submit for
-- auto-marked parts. Nullable, so old rows and writing/speaking stay null.
-- ---------------------------------------------------------------------------
alter table public.history
  add column if not exists elapsed_sec integer;
