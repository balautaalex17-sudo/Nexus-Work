-- 0047: isolate the PUBLIC landing-demo AI warm budget from the global
-- background-warm budget.
--
-- The unauthenticated landing demo actions (demoSearchAction / demoOpenAction)
-- shared the single global warm budget. Without isolation an abusive anonymous
-- visitor could drain the whole daily budget on cold topics and starve feed
-- warming / article leveling / glossing for every REAL (authenticated) user
-- until midnight UTC. Generalise warm_budget to a per-BUCKET daily counter so
-- the demo can only ever exhaust its own smaller bucket, never the product's.

-- Add the bucket dimension; existing single-key rows become the 'global' bucket.
alter table public.warm_budget add column if not exists bucket text not null default 'global';

-- Repoint the primary key to (bucket, day).
alter table public.warm_budget drop constraint if exists warm_budget_pkey;
alter table public.warm_budget add primary key (bucket, day);

-- Replace the 2-arg budget function with a bucket-aware one. The 3rd param
-- defaults to 'global', so the existing background callers (feed refresh /
-- article warm) that pass only {p_limit, p_cost} are unchanged; the landing
-- demo passes p_bucket => 'landing_demo' with its own smaller limit.
drop function if exists public.consume_warm_budget(integer, integer);

create or replace function public.consume_warm_budget(
  p_limit integer,
  p_cost integer default 1,
  p_bucket text default 'global'
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day text := to_char(now() at time zone 'utc', 'YYYY-MM-DD');
  v_count integer;
begin
  insert into public.warm_budget (bucket, day, count)
    values (p_bucket, v_day, p_cost)
  on conflict (bucket, day) do update
    set count = public.warm_budget.count + p_cost
  returning count into v_count;
  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_warm_budget(integer, integer, text) from public, anon, authenticated;
grant execute on function public.consume_warm_budget(integer, integer, text) to service_role;

notify pgrst, 'reload schema';
