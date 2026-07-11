-- Instant Learn (spec 2026-07-09): background-warm coordination.
-- warm_locks: at most ONE background job per key (feed refresh / article warm)
-- at a time; concurrent after() warms for a hot key would double-spend AI calls.
-- warm_budget: a GLOBAL daily cap on background warm AI spend (not per-user --
-- warming is shared-bank work). Service-role only, like pool_refill_locks.

create table if not exists public.warm_locks (
  lock_key text primary key,
  locked_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.warm_locks enable row level security;

-- Atomic acquire: insert the lock, or take over an EXPIRED one. Exactly one
-- caller wins; `found` is false when a live lock is held by someone else.
-- (Copies the proven acquire_pool_refill_lock pattern from 0042.)
create or replace function public.acquire_warm_lock(
  p_key text,
  p_ttl_seconds integer default 180
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  insert into public.warm_locks (lock_key, locked_at, expires_at)
    values (p_key, v_now, v_now + make_interval(secs => p_ttl_seconds))
  on conflict (lock_key) do update
    set locked_at = excluded.locked_at, expires_at = excluded.expires_at
    where warm_locks.expires_at < excluded.locked_at;
  return found;
end;
$$;

revoke all on function public.acquire_warm_lock(text, integer) from public, anon, authenticated;
grant execute on function public.acquire_warm_lock(text, integer) to service_role;

-- Daily global budget: one row per UTC day, atomic upsert-increment. Returns
-- true while the incremented count is still <= the limit. p_cost lets one
-- warmed article (level + gloss = 2 AI calls) consume 2 units in one round trip.
create table if not exists public.warm_budget (
  day text primary key,
  count integer not null default 0
);

alter table public.warm_budget enable row level security;

create or replace function public.consume_warm_budget(
  p_limit integer,
  p_cost integer default 1
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_day text := to_char(now() at time zone 'utc', 'YYYY-MM-DD');
  v_count integer;
begin
  insert into public.warm_budget (day, count)
    values (v_day, p_cost)
  on conflict (day) do update
    set count = public.warm_budget.count + p_cost
  returning count into v_count;
  return v_count <= p_limit;
end;
$$;

revoke all on function public.consume_warm_budget(integer, integer) from public, anon, authenticated;
grant execute on function public.consume_warm_budget(integer, integer) to service_role;

notify pgrst, 'reload schema';
