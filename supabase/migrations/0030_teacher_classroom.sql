-- Phase 7 — Teacher / classroom (the app's FIRST multi-tenant + cross-user RLS).
--
-- Everything here is ADDITIVE except one deliberate hardening: the profiles
-- UPDATE policy gains a `with check` that pins `role` unchanged (the P0
-- privilege-escalation lock). No existing single-user SELECT/INSERT policy is
-- touched. New cross-user reads are layered as SEPARATE permissive policies that
-- Postgres OR-combines with the existing "own row" policies, so the effective
-- rule becomes "own OR is-my-student" and every prior guarantee is preserved.
--
-- Idempotent (add column if not exists / create or replace / drop policy if
-- exists) so a re-apply is a no-op. Applied live via the Supabase MCP and
-- RLS-probe-verified before any UI consumes it (KTD6).

-- ===========================================================================
-- 1. profiles.role + the privilege-escalation lock (KTD1 / R10)
-- ===========================================================================
alter table public.profiles
  add column if not exists role text not null default 'student';

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('student', 'teacher'));

-- Reads the caller's CURRENT (committed) role with RLS bypassed. Used only by
-- the profiles UPDATE `with check` to assert role is unchanged. During an
-- UPDATE this returns the OLD role (statement snapshot), so any client attempt
-- to change role fails the check.
create or replace function public.current_profile_role()
returns text
language sql
security definer
set search_path = public, pg_catalog
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

revoke all on function public.current_profile_role() from public;
grant execute on function public.current_profile_role() to authenticated;

-- Re-create the existing own-profile UPDATE policy WITH a role-pin `with check`.
-- This STRENGTHENS the policy (adds a constraint); every legitimate profile
-- field still updates because they leave `role` untouched. The only blocked
-- write is one that changes `role` — which must go through become_teacher().
drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id and role = public.current_profile_role());

-- The ONLY path that flips a user to teacher. security definer (runs as the
-- table owner) so it bypasses the role-pin policy above. Granting the teacher
-- capability is an explicit act ("create a class"), never a client-set value.
create or replace function public.become_teacher()
returns void
language sql
security definer
set search_path = public, pg_catalog
as $$
  update public.profiles set role = 'teacher' where id = auth.uid();
$$;

revoke all on function public.become_teacher() from public;
grant execute on function public.become_teacher() to authenticated;

-- ===========================================================================
-- 2. classes + class_members
-- ===========================================================================
create table if not exists public.classes (
  id uuid primary key default uuid_generate_v4(),
  teacher_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 80),
  join_code text not null unique check (join_code ~ '^[A-Z2-9]{8}$'),
  archived_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists classes_teacher_idx on public.classes (teacher_id);

create table if not exists public.class_members (
  id uuid primary key default uuid_generate_v4(),
  class_id uuid not null references public.classes(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  consent_at timestamptz not null default now(),
  joined_at timestamptz not null default now(),
  unique (class_id, student_id)
);

create index if not exists class_members_student_idx on public.class_members (student_id);

alter table public.classes enable row level security;
alter table public.class_members enable row level security;

-- ===========================================================================
-- 3. security-definer membership helpers (locked search_path, RLS-bypassing)
--    These break the policy<->policy recursion that a plain cross-table
--    subquery would cause, and let a student join WITHOUT pre-reading classes.
-- ===========================================================================

-- "Is `p_student` a member of an ACTIVE (non-archived) class I (auth.uid) own?"
-- Drives the additive teacher read on history + the column-scoped profile view.
-- Archiving a class revokes this live read (the gradebook keeps grades via a
-- separate assignment-ownership path added in 0031).
create or replace function public.is_my_student(p_student uuid)
returns boolean
language sql
security definer
set search_path = public, pg_catalog
stable
as $$
  select exists (
    select 1
    from public.class_members cm
    join public.classes c on c.id = cm.class_id
    where c.teacher_id = auth.uid()
      and c.archived_at is null
      and cm.student_id = p_student
  );
$$;

-- "Am I (auth.uid) the teacher who owns class `p_class`?" Used by class_members
-- policies so they don't reference `classes` under RLS (no recursion).
create or replace function public.owns_class(p_class uuid)
returns boolean
language sql
security definer
set search_path = public, pg_catalog
stable
as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class and c.teacher_id = auth.uid()
  );
$$;

-- "Am I (auth.uid) a member of class `p_class`?" Lets a member read the class
-- name without a recursive class_members subquery in the classes policy.
create or replace function public.is_class_member(p_class uuid)
returns boolean
language sql
security definer
set search_path = public, pg_catalog
stable
as $$
  select exists (
    select 1 from public.class_members cm
    where cm.class_id = p_class and cm.student_id = auth.uid()
  );
$$;

revoke all on function public.is_my_student(uuid) from public;
revoke all on function public.owns_class(uuid) from public;
revoke all on function public.is_class_member(uuid) from public;
grant execute on function public.is_my_student(uuid) to authenticated;
grant execute on function public.owns_class(uuid) to authenticated;
grant execute on function public.is_class_member(uuid) to authenticated;

-- ===========================================================================
-- 4. RLS policies on the new tables
-- ===========================================================================

-- classes: a teacher fully manages their own classes; a member may SELECT a
-- class they belong to (to see its name). The two SELECT policies OR-combine.
drop policy if exists "Teacher manages own classes" on public.classes;
create policy "Teacher manages own classes"
  on public.classes for all
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

drop policy if exists "Members read their class" on public.classes;
create policy "Members read their class"
  on public.classes for select
  using (public.is_class_member(id));

-- class_members: students read + leave their OWN membership; the class teacher
-- reads + removes memberships of their classes. NOTE: there is deliberately NO
-- student INSERT policy — joining goes ONLY through join_class_by_code (a
-- security-definer fn), so a student cannot self-insert into an arbitrary
-- class_id they guessed (that would bypass the join code entirely).
drop policy if exists "Student reads own memberships" on public.class_members;
create policy "Student reads own memberships"
  on public.class_members for select
  using (student_id = (select auth.uid()));

drop policy if exists "Student leaves class" on public.class_members;
create policy "Student leaves class"
  on public.class_members for delete
  using (student_id = (select auth.uid()));

drop policy if exists "Teacher reads class roster" on public.class_members;
create policy "Teacher reads class roster"
  on public.class_members for select
  using (public.owns_class(class_id));

drop policy if exists "Teacher removes members" on public.class_members;
create policy "Teacher removes members"
  on public.class_members for delete
  using (public.owns_class(class_id));

-- history: ADDITIVE teacher read. OR-combines with "Users can view own history"
-- (untouched). No teacher INSERT/UPDATE/DELETE policy exists, so teachers are
-- strictly read-only on student data (R10).
drop policy if exists "Teachers read student history" on public.history;
create policy "Teachers read student history"
  on public.history for select
  using (public.is_my_student(user_id));

-- ===========================================================================
-- 5. join-by-code: parameterized, rate-limited, constant-time (KTD7 / R3)
-- ===========================================================================
-- security definer so a student needn't pre-read `classes`. Fully parameterized
-- static SQL (no EXECUTE / string-concat → no injection). Returns the SAME
-- generic 'not_found' for an invalid code AND a closed (archived) class (no
-- existence/teacher oracle). Idempotent via the unique(class_id, student_id).
-- Rate-limited per caller through the existing consume_auth_quota helper.
-- NB: the OUT column is `joined_class_id`, not `class_id`, so it cannot collide
-- with the `class_members.class_id` column referenced in the ON CONFLICT clause
-- (PL/pgSQL would otherwise raise "column reference is ambiguous").
create or replace function public.join_class_by_code(p_code text)
returns table(status text, joined_class_id uuid)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_uid uuid := auth.uid();
  v_class uuid;
  v_allowed boolean;
begin
  if v_uid is null then
    return query select 'not_found'::text, null::uuid;
    return;
  end if;

  -- defense-in-depth brute-force guard (an 8-char base32 space is ~1e12, so
  -- this is belt-and-suspenders): <=5/min, <=15/hour join attempts per user.
  select allowed into v_allowed
  from public.consume_auth_quota('join:' || v_uid::text, 5, 15);
  if not coalesce(v_allowed, false) then
    return query select 'rate_limited'::text, null::uuid;
    return;
  end if;

  select c.id into v_class
  from public.classes c
  where c.join_code = upper(trim(p_code))
    and c.archived_at is null;

  if v_class is null then
    return query select 'not_found'::text, null::uuid;  -- generic: no oracle
    return;
  end if;

  insert into public.class_members (class_id, student_id, consent_at)
  values (v_class, v_uid, now())
  on conflict (class_id, student_id) do nothing;  -- idempotent join

  return query select 'joined'::text, v_class;
end;
$$;

revoke all on function public.join_class_by_code(text) from public;
grant execute on function public.join_class_by_code(text) to authenticated;

-- ===========================================================================
-- 6. column-scoped teacher view of a student profile (KTD2 / R12)
-- ===========================================================================
-- A security-definer view (runs as owner → bypasses profiles RLS) that exposes
-- ONLY non-PII fields and filters rows to the caller's own students via
-- is_my_student. A teacher can therefore read a student's display_name /
-- cefr_level / target_exam but NEVER email / native_language / preferences, and
-- this survives future profiles column additions without re-widening exposure.
create or replace view public.teacher_student_card
with (security_invoker = false)
as
  select p.id, p.display_name, p.cefr_level, p.target_exam
  from public.profiles p
  where public.is_my_student(p.id);

grant select on public.teacher_student_card to authenticated;

notify pgrst, 'reload schema';
