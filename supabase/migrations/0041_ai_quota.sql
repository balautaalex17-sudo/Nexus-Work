-- Adds a single-purpose DAILY AI-generation quota check on top of the
-- existing public.api_usage table (0010_api_usage.sql). Reuses that table's
-- (user_id, bucket, count, updated_at) shape as-is -- no new columns needed --
-- with a distinct "aiquota:" bucket prefix so it can never collide with the
-- "min:"/"day:" buckets written by the pre-existing two-arg overload
-- consume_ai_quota(p_minute_cap integer, p_day_cap integer). Postgres
-- resolves overloaded functions by argument count/name, so this coexists
-- with (and does not replace) that function; nothing currently calls it.
create or replace function public.consume_ai_quota(
  p_limit integer
) returns table(allowed boolean, day_count integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := now() at time zone 'utc';
  -- UTC calendar-day bucket: the day boundary is UTC midnight, not the
  -- caller's local time.
  v_bucket text := 'aiquota:' || to_char(v_now, 'YYYY-MM-DD');
  v_count integer;
begin
  if v_user_id is null then
    return query select false, 0;
    return;
  end if;

  -- Atomic upsert-increment: concurrent requests for the same user+day
  -- serialize on this row's lock, so two simultaneous generations can't both
  -- read a stale count and both slip under the cap.
  insert into public.api_usage(user_id, bucket, count)
    values (v_user_id, v_bucket, 1)
  on conflict (user_id, bucket)
    do update set count = public.api_usage.count + 1, updated_at = v_now
  returning count into v_count;

  return query select (v_count <= p_limit), v_count;
end;
$$;

revoke all on function public.consume_ai_quota(integer) from public, anon;
grant execute on function public.consume_ai_quota(integer) to authenticated;

notify pgrst, 'reload schema';
