-- Phase 0b: extend the existing profiles table with profile + preference fields.
-- Additive and idempotent; the production app does not read these columns yet.

alter table public.profiles
  add column if not exists native_language text,
  add column if not exists ui_language text not null default 'en',
  add column if not exists target_exam text,
  add column if not exists exam_date date,
  add column if not exists cefr_level text,
  add column if not exists preferences jsonb not null default '{}'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

-- Constrained scalars (idempotent: drop-if-exists then add).
alter table public.profiles drop constraint if exists profiles_target_exam_check;
alter table public.profiles
  add constraint profiles_target_exam_check
  check (target_exam is null or target_exam in ('KET', 'PET', 'FCE', 'CAE', 'CPE'));

alter table public.profiles drop constraint if exists profiles_cefr_level_check;
alter table public.profiles
  add constraint profiles_cefr_level_check
  check (cefr_level is null or cefr_level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2'));

-- Allow a defensive upsert from the settings save (the trigger already
-- provisions every row, so this only matters in edge cases). Reads/updates are
-- covered by the existing table-wide policies.
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check ((select auth.uid()) = id);
