-- Adaptive placement assessment (C1). A DEDICATED table — NOT an extension of
-- `sessions` (whose exam/template are NOT NULL, so a placement insert would fail).
-- Holds the per-answer adaptive state (refresh-safe) + the final result. Additive
-- and RLS-scoped to the owning user, mirroring 0019_mock_sessions.sql.

create table if not exists public.placement_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  state jsonb not null default '{}'::jsonb,
  result jsonb,
  status text not null default 'in_progress',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists placement_sessions_user_created_idx
  on public.placement_sessions (user_id, created_at desc);

alter table public.placement_sessions enable row level security;

drop policy if exists "Users can view own placement sessions" on public.placement_sessions;
drop policy if exists "Users can insert own placement sessions" on public.placement_sessions;
drop policy if exists "Users can update own placement sessions" on public.placement_sessions;
drop policy if exists "Users can delete own placement sessions" on public.placement_sessions;

create policy "Users can view own placement sessions"
  on public.placement_sessions for select
  using ((select auth.uid()) = user_id);

create policy "Users can insert own placement sessions"
  on public.placement_sessions for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update own placement sessions"
  on public.placement_sessions for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own placement sessions"
  on public.placement_sessions for delete
  using ((select auth.uid()) = user_id);
