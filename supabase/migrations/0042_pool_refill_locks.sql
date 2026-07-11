-- Per-cell refill locks: at most ONE background admission batch (k paid
-- generations + judge calls) per (exam, part, genre) cell at a time.
-- Concurrent after() fills for a hot cell would otherwise double-spend.
-- Service-role only (no policies), like exercise_pool writes; a crashed
-- holder is covered by expires_at, not by release.

create table if not exists public.pool_refill_locks (
  cell_key text primary key,
  locked_at timestamptz not null default now(),
  expires_at timestamptz not null
);

alter table public.pool_refill_locks enable row level security;

-- Atomic acquire: insert the lock, or take over an EXPIRED one. Exactly one
-- caller wins; `found` is false when a live lock is held by someone else.
create or replace function public.acquire_pool_refill_lock(
  p_cell_key text,
  p_ttl_seconds integer default 180
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
begin
  insert into public.pool_refill_locks (cell_key, locked_at, expires_at)
    values (p_cell_key, v_now, v_now + make_interval(secs => p_ttl_seconds))
  on conflict (cell_key) do update
    set locked_at = excluded.locked_at, expires_at = excluded.expires_at
    where pool_refill_locks.expires_at < excluded.locked_at;
  return found;
end;
$$;

revoke all on function public.acquire_pool_refill_lock(text, integer) from public, anon, authenticated;
grant execute on function public.acquire_pool_refill_lock(text, integer) to service_role;

notify pgrst, 'reload schema';
