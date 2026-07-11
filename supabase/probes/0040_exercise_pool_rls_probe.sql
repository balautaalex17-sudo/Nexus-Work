-- RLS negative probes for migration 0040 (exercise_pool + pool_serves).
-- Run AFTER applying 0040, via the Supabase SQL editor or MCP execute_sql.
-- Everything runs inside one rolled-back transaction: no state survives.
--
-- Expected output (see the `probe` column of each SELECT):
--   P1 shared-row read allowed       -> 1 row visible
--   P2 cross-user personal-row read  -> 0 rows visible
--   P3 own personal-row read         -> 1 row visible
--   P4 authenticated INSERT denied   -> 'P4 PASS: insert denied'
--   P5 cross-user pool_serves read   -> 0 rows visible
--   P6 own pool_serves insert+read   -> 1 row visible
--   P7 own serve survives own DELETE -> 1 row visible (append-only log)
--
-- The two fixture users are throwaway rows in auth.users (only `id` is
-- required); the signup trigger may create profiles for them — harmless,
-- everything rolls back.

begin;

-- Fixtures (service-role context: RLS not yet applied).
insert into auth.users (id) values
  ('11111111-1111-1111-1111-111111111111'),
  ('22222222-2222-2222-2222-222222222222');

insert into public.exercise_pool (id, exam, part, exercise, title, topic_normalized, user_id) values
  ('aaaaaaaa-0000-0000-0000-000000000001', 'FCE', 'part5', '{}'::jsonb, 'Shared row', 'shared topic', null),
  ('aaaaaaaa-0000-0000-0000-000000000002', 'FCE', 'part5', '{}'::jsonb, 'User1 personal row', 'personal topic', '11111111-1111-1111-1111-111111111111');

-- Impersonate user 2 (the "attacker" for cross-user checks).
set local role authenticated;
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

-- P1: shared rows visible to any signed-in user (expect 1).
select 'P1 shared-row read (expect 1)' as probe, count(*) from public.exercise_pool where user_id is null;

-- P2: user 1's personal row must be INVISIBLE to user 2 (expect 0).
select 'P2 cross-user personal-row read (expect 0)' as probe, count(*) from public.exercise_pool where id = 'aaaaaaaa-0000-0000-0000-000000000002';

-- P4: authenticated direct INSERT on exercise_pool must be DENIED
-- (no write policy exists; only the service-role admin client writes).
do $$
begin
  insert into public.exercise_pool (exam, part, exercise, title, topic_normalized)
  values ('FCE', 'part5', '{}'::jsonb, 'Illegal insert', 'illegal');
  raise exception 'P4 FAIL: authenticated insert was allowed';
exception
  when insufficient_privilege then raise notice 'P4 PASS: insert denied';
  when others then
    if sqlerrm like '%row-level security%' then
      raise notice 'P4 PASS: insert denied';
    else
      raise;
    end if;
end $$;

-- P6a: user 2 records their own serve of the shared row (must succeed).
insert into public.pool_serves (user_id, row_id)
values ('22222222-2222-2222-2222-222222222222', 'aaaaaaaa-0000-0000-0000-000000000001');
select 'P6 own pool_serves insert+read (expect 1)' as probe, count(*) from public.pool_serves;

-- Switch to user 1: their view of pool_serves must not include user 2's record.
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

-- P5: cross-user pool_serves read (expect 0 — user 2's serve is invisible).
select 'P5 cross-user pool_serves read (expect 0)' as probe, count(*) from public.pool_serves;

-- P7: the serve log is append-only — a learner must NOT be able to delete
-- (or update) their own serve record to get a known paper re-served.
set local request.jwt.claims = '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
delete from public.pool_serves where user_id = '22222222-2222-2222-2222-222222222222';
select 'P7 own serve survives own DELETE (expect 1)' as probe, count(*) from public.pool_serves
  where user_id = '22222222-2222-2222-2222-222222222222';
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

-- P3: user 1 sees their own personal row (expect 1).
select 'P3 own personal-row read (expect 1)' as probe, count(*) from public.exercise_pool where id = 'aaaaaaaa-0000-0000-0000-000000000002';

rollback;
