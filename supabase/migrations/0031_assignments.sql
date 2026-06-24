-- Phase 7 / Phase B — assignments (homework) + the history.assignment_id tag.
--
-- Additive. An assignment is EITHER a part-homework (exam + part) OR a
-- custom-test assignment (custom_test_id) — enforced by a check. A homework
-- submission is a normal auto-graded attempt with assignment_id set; the unique
-- partial index enforces one attempt per (assignment, student) so the gradebook
-- cell is unambiguous (R13). Two new security-definer helpers extend reads:
--   - is_assigned_to_me  → a student can read a custom test assigned to a class
--     they are in (the existing custom_tests policy is owner-only).
--   - is_my_assignment_submission → a teacher can read any history row tagged
--     with one of THEIR assignments, even after the student leaves/is removed,
--     so the gradebook keys off assignment ownership (KTD5/KTD8), not membership.

-- ===========================================================================
-- 1. assignments
-- ===========================================================================
create table if not exists public.assignments (
  id uuid primary key default uuid_generate_v4(),
  class_id uuid not null references public.classes(id) on delete cascade,
  exam text,
  part text,
  -- on delete CASCADE (not set null): a custom-test assignment has no exam/part,
  -- so nulling custom_test_id would violate assignments_target_check. Deleting
  -- the test therefore removes its assignment; the graded history attempts
  -- survive (history.assignment_id is on delete set null).
  custom_test_id uuid references public.custom_tests(id) on delete cascade,
  deadline timestamptz,
  created_at timestamptz not null default now(),
  constraint assignments_target_check
    check ((exam is not null and part is not null) or custom_test_id is not null)
);

create index if not exists assignments_class_idx on public.assignments (class_id);

alter table public.assignments enable row level security;

-- ===========================================================================
-- 2. history.assignment_id + one-attempt-per-assignment
-- ===========================================================================
alter table public.history
  add column if not exists assignment_id uuid references public.assignments(id) on delete set null;

-- one submission per student per assignment (R13). Partial so untagged practice
-- (assignment_id null) is unconstrained.
create unique index if not exists history_assignment_user_unique
  on public.history (assignment_id, user_id)
  where assignment_id is not null;

create index if not exists history_assignment_idx on public.history (assignment_id);

-- ===========================================================================
-- 3. security-definer read helpers
-- ===========================================================================

-- "Is custom test `p_custom_test` assigned to a class I (auth.uid) am in?"
create or replace function public.is_assigned_to_me(p_custom_test uuid)
returns boolean
language sql
security definer
set search_path = public, pg_catalog
stable
as $$
  select exists (
    select 1
    from public.assignments a
    join public.class_members cm on cm.class_id = a.class_id
    where a.custom_test_id = p_custom_test
      and cm.student_id = auth.uid()
  );
$$;

-- "Does assignment `p_assignment` belong to a class I (auth.uid) own?" Lets a
-- teacher read graded submissions of their assignments regardless of current
-- membership (the gradebook survives a student leaving / being removed).
create or replace function public.is_my_assignment_submission(p_assignment uuid)
returns boolean
language sql
security definer
set search_path = public, pg_catalog
stable
as $$
  select exists (
    select 1
    from public.assignments a
    join public.classes c on c.id = a.class_id
    where a.id = p_assignment
      and c.teacher_id = auth.uid()
  );
$$;

revoke all on function public.is_assigned_to_me(uuid) from public;
revoke all on function public.is_my_assignment_submission(uuid) from public;
grant execute on function public.is_assigned_to_me(uuid) to authenticated;
grant execute on function public.is_my_assignment_submission(uuid) to authenticated;

-- ===========================================================================
-- 4. policies
-- ===========================================================================

-- assignments: the class teacher CRUDs; class members read.
drop policy if exists "Teacher manages class assignments" on public.assignments;
create policy "Teacher manages class assignments"
  on public.assignments for all
  using (public.owns_class(class_id))
  with check (public.owns_class(class_id));

drop policy if exists "Members read class assignments" on public.assignments;
create policy "Members read class assignments"
  on public.assignments for select
  using (public.is_class_member(class_id));

-- custom_tests: ADDITIVE student read of a custom test assigned to their class.
-- OR-combines with the existing owner-only policies (untouched).
drop policy if exists "Students read assigned custom tests" on public.custom_tests;
create policy "Students read assigned custom tests"
  on public.custom_tests for select
  using (public.is_assigned_to_me(id));

-- history: ADDITIVE teacher read of submissions to their assignments (gradebook
-- read, membership-independent). OR-combines with own + is_my_student.
drop policy if exists "Teachers read assignment submissions" on public.history;
create policy "Teachers read assignment submissions"
  on public.history for select
  using (assignment_id is not null and public.is_my_assignment_submission(assignment_id));

notify pgrst, 'reload schema';
