-- Committed adaptive study plan. One ACTIVE plan per user (a partial unique index
-- enforces it); re-committing archives the prior plan and inserts a fresh one.
-- The frozen weekly skill schedule lives in `weekly_focus` and the per-day
-- explicit task ticks in `completions` (jsonb, mirroring history.mistake_log /
-- profiles.preferences). Availability (days/week, minutes/day) is part of the
-- commitment, so it lives here, not in profiles.preferences. Additive and
-- RLS-scoped to the owning user, mirroring 0037_placement_sessions.sql.

create table if not exists public.study_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  exam text not null,
  exam_date date,
  days_per_week int not null,
  minutes_per_day int not null,
  weekly_focus jsonb not null default '[]'::jsonb,
  completions jsonb not null default '{}'::jsonb,
  committed_at timestamptz not null default now(),
  archived_at timestamptz,
  status text not null default 'active',
  constraint study_plans_days_per_week_check check (days_per_week between 1 and 7),
  constraint study_plans_minutes_per_day_check check (minutes_per_day between 5 and 240),
  constraint study_plans_status_check check (status in ('active', 'archived'))
);

-- One active plan per user. Archiving sets archived_at, freeing the slot for a
-- re-commit. A non-partial unique on user_id would block ever keeping plan history.
create unique index if not exists study_plans_one_active_idx
  on public.study_plans (user_id)
  where archived_at is null;

-- Newest-first reads of a user's plan history (the active plan + archived ones).
create index if not exists study_plans_user_committed_idx
  on public.study_plans (user_id, committed_at desc);

alter table public.study_plans enable row level security;

drop policy if exists "Users can view own study plans" on public.study_plans;
drop policy if exists "Users can insert own study plans" on public.study_plans;
drop policy if exists "Users can update own study plans" on public.study_plans;
drop policy if exists "Users can delete own study plans" on public.study_plans;

create policy "Users can view own study plans"
  on public.study_plans for select
  using ((select auth.uid()) = user_id);

create policy "Users can insert own study plans"
  on public.study_plans for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update own study plans"
  on public.study_plans for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own study plans"
  on public.study_plans for delete
  using ((select auth.uid()) = user_id);
