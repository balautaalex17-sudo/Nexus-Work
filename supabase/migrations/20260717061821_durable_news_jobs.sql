-- Durable Learn News pipeline.
--
-- The browser never owns long article generation. Product-visible job state
-- lives here while Vercel Workflow owns durable execution. Daily editions are
-- published atomically, so the last good edition remains visible until its
-- replacement is complete.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

alter table public.leveled_articles
  add column if not exists edition_key text,
  add column if not exists generation_version text,
  add column if not exists content_language text,
  add column if not exists profile_key text;

update public.leveled_articles
set
  generation_version = coalesce(generation_version, 'article-v2'),
  content_language = coalesce(content_language, body->>'language', 'en'),
  profile_key = coalesce(profile_key, body->>'profile_key')
where generation_version is null
   or content_language is null
   or profile_key is null;

create index if not exists leveled_articles_partition_v2_idx
  on public.leveled_articles (
    topic,
    level,
    content_language,
    profile_key,
    edition_key,
    created_at desc
  );

create unique index if not exists leveled_articles_edition_source_uidx
  on public.leveled_articles (
    edition_key,
    topic,
    level,
    content_language,
    profile_key,
    source_url
  )
  where edition_key is not null and source_url is not null;

create table if not exists public.news_editions (
  edition_key text primary key,
  edition_date date not null,
  timezone text not null,
  generation_version text not null,
  status text not null default 'starting'
    check (status in ('starting', 'running', 'published', 'failed')),
  stage text not null default 'queued',
  attempt_token uuid not null default gen_random_uuid(),
  workflow_run_id text,
  correlation_id uuid not null default gen_random_uuid(),
  trigger_count integer not null default 1,
  retry_count integer not null default 0,
  planned_cells jsonb not null default '[]'::jsonb,
  stage_timings jsonb not null default '{}'::jsonb,
  errors jsonb not null default '[]'::jsonb,
  article_count integer not null default 0,
  started_at timestamptz,
  heartbeat_at timestamptz not null default now(),
  deadline_at timestamptz not null default (now() + interval '30 minutes'),
  completed_at timestamptz,
  duration_ms bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (edition_date, timezone, generation_version)
);

create index if not exists news_editions_published_idx
  on public.news_editions (status, edition_date desc, completed_at desc);

alter table public.news_editions enable row level security;
drop policy if exists "Authenticated read news editions" on public.news_editions;
create policy "Authenticated read news editions"
  on public.news_editions for select
  to authenticated
  using ((select auth.uid()) is not null);
grant select on public.news_editions to authenticated;
revoke all on public.news_editions from anon;

create or replace view public.news_refresh_health
with (security_invoker = true)
as
select
  (now() at time zone 'Europe/Bucharest')::date as expected_edition_date,
  latest.edition_key,
  latest.edition_date,
  latest.status,
  latest.stage,
  latest.started_at,
  latest.completed_at,
  latest.duration_ms,
  latest.article_count,
  latest.errors,
  coalesce(latest.edition_date < (now() at time zone 'Europe/Bucharest')::date, true) as refresh_missed
from (select 1) seed
left join lateral (
  select * from public.news_editions
  order by edition_date desc, created_at desc
  limit 1
) latest on true;

grant select on public.news_refresh_health to authenticated;
revoke all on public.news_refresh_health from anon;

create table if not exists public.news_article_jobs (
  id uuid primary key default gen_random_uuid(),
  job_key text not null unique,
  article_id text not null references public.leveled_articles(id) on delete cascade,
  generation_version text not null,
  status text not null default 'starting'
    check (status in ('starting', 'running', 'published', 'failed')),
  stage text not null default 'queued',
  attempt_token uuid not null default gen_random_uuid(),
  workflow_run_id text,
  correlation_id uuid not null default gen_random_uuid(),
  requested_by uuid references auth.users(id) on delete set null,
  request_count integer not null default 1,
  retry_count integer not null default 0,
  provider_attempts integer not null default 0,
  preview jsonb,
  stage_timings jsonb not null default '{}'::jsonb,
  error_code text,
  error_message text,
  retryable boolean not null default true,
  enrichment_status text not null default 'pending'
    check (enrichment_status in ('pending', 'running', 'complete', 'failed')),
  enrichment_error text,
  started_at timestamptz not null default now(),
  heartbeat_at timestamptz not null default now(),
  deadline_at timestamptz not null default (now() + interval '20 minutes'),
  finished_at timestamptz,
  published_at timestamptz,
  duration_ms bigint,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists news_article_jobs_article_idx
  on public.news_article_jobs (article_id, created_at desc);
create index if not exists news_article_jobs_active_idx
  on public.news_article_jobs (status, heartbeat_at)
  where status in ('starting', 'running');

alter table public.news_article_jobs enable row level security;
drop policy if exists "Authenticated read news article jobs" on public.news_article_jobs;
create policy "Authenticated read news article jobs"
  on public.news_article_jobs for select
  to authenticated
  using ((select auth.uid()) is not null);
grant select on public.news_article_jobs to authenticated;
revoke all on public.news_article_jobs from anon;

-- Realtime lets an open reader refresh as soon as the shared job publishes.
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'news_article_jobs'
  ) then
    alter publication supabase_realtime add table public.news_article_jobs;
  end if;
end;
$$;

create or replace function public.request_news_article_job(
  p_article_id text,
  p_generation_version text,
  p_requested_by uuid default null,
  p_retry_failed boolean default false
) returns table (
  job_id uuid,
  attempt_token uuid,
  job_status text,
  job_stage text,
  should_start boolean,
  correlation_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_job public.news_article_jobs%rowtype;
  v_has_article boolean;
  v_has_body boolean;
  v_level text;
begin
  select true,
         (body->'leveled' is not null and body->'leveled' <> 'null'::jsonb),
         level
    into v_has_article, v_has_body, v_level
  from public.leveled_articles
  where id = p_article_id;

  if coalesce(v_has_article, false) = false then
    raise exception 'ARTICLE_NOT_FOUND';
  end if;

  insert into public.news_article_jobs (
    job_key,
    article_id,
    generation_version,
    requested_by
  ) values (
    p_article_id || ':' || p_generation_version,
    p_article_id,
    p_generation_version,
    p_requested_by
  )
  on conflict (job_key) do update
    set request_count = public.news_article_jobs.request_count + 1,
        requested_by = coalesce(excluded.requested_by, public.news_article_jobs.requested_by),
        updated_at = now();

  select * into v_job
  from public.news_article_jobs
  where job_key = p_article_id || ':' || p_generation_version
  for update;

  if v_job.status = 'starting' and v_job.workflow_run_id is null then
    update public.news_article_jobs
    set deadline_at = now() + case
          when v_level in ('C1', 'C2') then interval '20 seconds'
          else interval '20 minutes'
        end,
        updated_at = now()
    where id = v_job.id
    returning * into v_job;
  end if;

  if v_has_body then
    update public.news_article_jobs
    set status = 'published',
        stage = 'published',
        retryable = false,
        published_at = coalesce(published_at, now()),
        finished_at = coalesce(finished_at, now()),
        updated_at = now()
    where id = v_job.id
    returning * into v_job;
  elsif v_job.status in ('starting', 'running')
        and (v_job.deadline_at < now() or v_job.heartbeat_at < now() - interval '4 minutes') then
    update public.news_article_jobs
    set status = 'failed',
        stage = 'failed',
        error_code = 'JOB_STALLED',
        error_message = 'Generation stopped reporting progress. Retry to start a fresh attempt.',
        retryable = true,
        finished_at = now(),
        updated_at = now()
    where id = v_job.id
    returning * into v_job;
  end if;

  if v_job.status = 'failed' and p_retry_failed and v_job.retry_count < 2 then
    update public.news_article_jobs
    set status = 'starting',
        stage = 'queued',
        attempt_token = gen_random_uuid(),
        workflow_run_id = null,
        retry_count = retry_count + 1,
        provider_attempts = 0,
        preview = null,
        stage_timings = '{}'::jsonb,
        error_code = null,
        error_message = null,
        retryable = true,
        enrichment_status = 'pending',
        enrichment_error = null,
        started_at = now(),
        heartbeat_at = now(),
        deadline_at = now() + case
          when v_level in ('C1', 'C2') then interval '20 seconds'
          else interval '20 minutes'
        end,
        finished_at = null,
        published_at = null,
        duration_ms = null,
        updated_at = now()
    where id = v_job.id
    returning * into v_job;
  end if;

  job_id := v_job.id;
  attempt_token := v_job.attempt_token;
  job_status := v_job.status;
  job_stage := v_job.stage;
  correlation_id := v_job.correlation_id;
  should_start := v_job.status = 'starting' and v_job.workflow_run_id is null;

  if should_start then
    -- Claim the start inside this transaction. A duplicate request sees this
    -- sentinel and cannot start a second Workflow run.
    update public.news_article_jobs as claimed_job
    set workflow_run_id = 'starting', updated_at = now()
    where claimed_job.id = v_job.id
      and claimed_job.attempt_token = v_job.attempt_token;
  end if;

  return next;
end;
$$;

create or replace function public.heartbeat_news_article_job(
  p_job_id uuid,
  p_attempt_token uuid,
  p_stage text,
  p_duration_ms bigint default null,
  p_provider_attempts integer default 0,
  p_preview jsonb default null,
  p_details jsonb default '{}'::jsonb
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.news_article_jobs
  set status = 'running',
      stage = p_stage,
      heartbeat_at = now(),
      provider_attempts = provider_attempts + greatest(0, p_provider_attempts),
      preview = coalesce(p_preview, preview),
      stage_timings = case
        when p_duration_ms is null then stage_timings
        else stage_timings || jsonb_build_object(
          p_stage,
          coalesce(p_details, '{}'::jsonb) || jsonb_build_object(
            'durationMs', p_duration_ms,
            'completedAt', now()
          )
        )
      end,
      updated_at = now()
  where id = p_job_id
    and attempt_token = p_attempt_token
    and status in ('starting', 'running')
    and deadline_at >= now();
  return found;
end;
$$;

create or replace function public.fail_news_article_job(
  p_job_id uuid,
  p_attempt_token uuid,
  p_error_code text,
  p_error_message text,
  p_retryable boolean default true
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.news_article_jobs
  set status = 'failed',
      stage = 'failed',
      error_code = left(p_error_code, 80),
      error_message = left(p_error_message, 800),
      retryable = p_retryable,
      heartbeat_at = now(),
      finished_at = now(),
      duration_ms = greatest(0, floor(extract(epoch from (now() - started_at)) * 1000)::bigint),
      updated_at = now()
  where id = p_job_id
    and attempt_token = p_attempt_token
    and status in ('starting', 'running');
  return found;
end;
$$;

create or replace function public.expire_stale_news_article_job(p_job_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.news_article_jobs
  set status = 'failed',
      stage = 'failed',
      error_code = 'JOB_STALLED',
      error_message = 'Generation stopped reporting progress. Retry to start a fresh attempt.',
      retryable = true,
      finished_at = now(),
      duration_ms = greatest(0, floor(extract(epoch from (now() - started_at)) * 1000)::bigint),
      updated_at = now()
  where id = p_job_id
    and status in ('starting', 'running')
    and (deadline_at < now() or heartbeat_at < now() - interval '4 minutes');
  return found;
end;
$$;

create or replace function public.publish_news_article_job(
  p_job_id uuid,
  p_attempt_token uuid,
  p_leveled jsonb,
  p_stage_timings jsonb default '{}'::jsonb
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_article_id text;
begin
  select article_id into v_article_id
  from public.news_article_jobs
  where id = p_job_id
    and attempt_token = p_attempt_token
    and status in ('starting', 'running')
    and deadline_at >= now()
  for update;

  if v_article_id is null then
    return false;
  end if;

  update public.leveled_articles
  set body = jsonb_set(body, '{leveled}', p_leveled, true),
      last_used_at = now()
  where id = v_article_id;

  if not found then
    raise exception 'ARTICLE_NOT_FOUND';
  end if;

  update public.news_article_jobs
  set status = 'published',
      stage = 'published',
      retryable = false,
      preview = null,
      stage_timings = stage_timings || coalesce(p_stage_timings, '{}'::jsonb),
      heartbeat_at = now(),
      published_at = now(),
      finished_at = now(),
      duration_ms = greatest(0, floor(extract(epoch from (now() - started_at)) * 1000)::bigint),
      updated_at = now()
  where id = p_job_id and attempt_token = p_attempt_token;

  return true;
end;
$$;

create or replace function public.complete_news_article_enrichment(
  p_job_id uuid,
  p_attempt_token uuid,
  p_enrichment jsonb default null,
  p_error text default null
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_article_id text;
begin
  select article_id into v_article_id
  from public.news_article_jobs
  where id = p_job_id
    and attempt_token = p_attempt_token
    and status = 'published'
  for update;

  if v_article_id is null then return false; end if;

  if p_enrichment is not null then
    update public.leveled_articles
    set body = jsonb_set(
          body,
          '{leveled}',
          coalesce(body->'leveled', '{}'::jsonb) || p_enrichment,
          true
        ),
        last_used_at = now()
    where id = v_article_id;
  end if;

  update public.news_article_jobs
  set enrichment_status = case when p_error is null then 'complete' else 'failed' end,
      enrichment_error = case when p_error is null then null else left(p_error, 800) end,
      updated_at = now()
  where id = p_job_id and attempt_token = p_attempt_token;
  return true;
end;
$$;

create or replace function public.begin_news_edition(
  p_edition_key text,
  p_edition_date date,
  p_timezone text,
  p_generation_version text,
  p_planned_cells jsonb default '[]'::jsonb
) returns table (
  should_start boolean,
  edition_status text,
  attempt_token uuid,
  correlation_id uuid
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_edition public.news_editions%rowtype;
begin
  insert into public.news_editions (
    edition_key, edition_date, timezone, generation_version, planned_cells
  ) values (
    p_edition_key, p_edition_date, p_timezone, p_generation_version, p_planned_cells
  )
  on conflict (edition_key) do update
    set trigger_count = public.news_editions.trigger_count + 1,
        planned_cells = case
          when public.news_editions.status = 'published' then public.news_editions.planned_cells
          else excluded.planned_cells
        end,
        updated_at = now();

  select * into v_edition
  from public.news_editions
  where edition_key = p_edition_key
  for update;

  if v_edition.status in ('starting', 'running')
     and (v_edition.deadline_at < now() or v_edition.heartbeat_at < now() - interval '10 minutes') then
    update public.news_editions
    set status = 'failed',
        stage = 'failed',
        errors = errors || jsonb_build_array(jsonb_build_object(
          'code', 'EDITION_STALLED',
          'message', 'The edition stopped reporting progress.',
          'at', now()
        )),
        completed_at = now(),
        updated_at = now()
    where edition_key = p_edition_key
    returning * into v_edition;
  end if;

  if v_edition.status = 'failed' and v_edition.retry_count < 2 then
    update public.news_editions
    set status = 'starting',
        stage = 'queued',
        attempt_token = gen_random_uuid(),
        workflow_run_id = null,
        retry_count = retry_count + 1,
        stage_timings = '{}'::jsonb,
        errors = '[]'::jsonb,
        article_count = 0,
        started_at = null,
        heartbeat_at = now(),
        deadline_at = now() + interval '30 minutes',
        completed_at = null,
        duration_ms = null,
        updated_at = now()
    where edition_key = p_edition_key
    returning * into v_edition;
  end if;

  should_start := v_edition.status = 'starting' and v_edition.workflow_run_id is null;
  edition_status := v_edition.status;
  attempt_token := v_edition.attempt_token;
  correlation_id := v_edition.correlation_id;

  if should_start then
    update public.news_editions as claimed_edition
    set workflow_run_id = 'starting',
        started_at = coalesce(started_at, now()),
        heartbeat_at = now(),
        updated_at = now()
    where claimed_edition.edition_key = p_edition_key
      and claimed_edition.attempt_token = v_edition.attempt_token;
  end if;

  return next;
end;
$$;

create or replace function public.heartbeat_news_edition(
  p_edition_key text,
  p_attempt_token uuid,
  p_stage text,
  p_duration_ms bigint default null,
  p_details jsonb default '{}'::jsonb
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.news_editions
  set status = 'running',
      stage = p_stage,
      heartbeat_at = now(),
      stage_timings = case
        when p_duration_ms is null then stage_timings
        else stage_timings || jsonb_build_object(
          p_stage,
          coalesce(p_details, '{}'::jsonb) || jsonb_build_object(
            'durationMs', p_duration_ms,
            'completedAt', now()
          )
        )
      end,
      updated_at = now()
  where edition_key = p_edition_key
    and attempt_token = p_attempt_token
    and status in ('starting', 'running')
    and deadline_at >= now();
  return found;
end;
$$;

create or replace function public.publish_news_edition(
  p_edition_key text,
  p_attempt_token uuid
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.news_editions
  set status = 'published',
      stage = 'published',
      article_count = (
        select count(*) from public.leveled_articles a
        where a.edition_key = p_edition_key
      ),
      heartbeat_at = now(),
      completed_at = now(),
      duration_ms = greatest(0, floor(extract(epoch from (now() - started_at)) * 1000)::bigint),
      updated_at = now()
  where edition_key = p_edition_key
    and attempt_token = p_attempt_token
    and status in ('starting', 'running')
    and exists (
      select 1 from public.leveled_articles a where a.edition_key = p_edition_key
    );
  return found;
end;
$$;

create or replace function public.fail_news_edition(
  p_edition_key text,
  p_attempt_token uuid,
  p_error_code text,
  p_error_message text
) returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.news_editions
  set status = 'failed',
      stage = 'failed',
      errors = errors || jsonb_build_array(jsonb_build_object(
        'code', left(p_error_code, 80),
        'message', left(p_error_message, 800),
        'at', now()
      )),
      heartbeat_at = now(),
      completed_at = now(),
      duration_ms = greatest(0, floor(extract(epoch from (now() - started_at)) * 1000)::bigint),
      updated_at = now()
  where edition_key = p_edition_key
    and attempt_token = p_attempt_token
    and status in ('starting', 'running');
  return found;
end;
$$;

-- All mutation functions are server-only. The authenticated role only receives
-- SELECT through the RLS policies above.
revoke all on function public.request_news_article_job(text, text, uuid, boolean) from public, anon, authenticated;
revoke all on function public.heartbeat_news_article_job(uuid, uuid, text, bigint, integer, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.fail_news_article_job(uuid, uuid, text, text, boolean) from public, anon, authenticated;
revoke all on function public.expire_stale_news_article_job(uuid) from public, anon, authenticated;
revoke all on function public.publish_news_article_job(uuid, uuid, jsonb, jsonb) from public, anon, authenticated;
revoke all on function public.complete_news_article_enrichment(uuid, uuid, jsonb, text) from public, anon, authenticated;
revoke all on function public.begin_news_edition(text, date, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.heartbeat_news_edition(text, uuid, text, bigint, jsonb) from public, anon, authenticated;
revoke all on function public.publish_news_edition(text, uuid) from public, anon, authenticated;
revoke all on function public.fail_news_edition(text, uuid, text, text) from public, anon, authenticated;

grant execute on function public.request_news_article_job(text, text, uuid, boolean) to service_role;
grant execute on function public.heartbeat_news_article_job(uuid, uuid, text, bigint, integer, jsonb, jsonb) to service_role;
grant execute on function public.fail_news_article_job(uuid, uuid, text, text, boolean) to service_role;
grant execute on function public.expire_stale_news_article_job(uuid) to service_role;
grant execute on function public.publish_news_article_job(uuid, uuid, jsonb, jsonb) to service_role;
grant execute on function public.complete_news_article_enrichment(uuid, uuid, jsonb, text) to service_role;
grant execute on function public.begin_news_edition(text, date, text, text, jsonb) to service_role;
grant execute on function public.heartbeat_news_edition(text, uuid, text, bigint, jsonb) to service_role;
grant execute on function public.publish_news_edition(text, uuid) to service_role;
grant execute on function public.fail_news_edition(text, uuid, text, text) to service_role;

-- Scheduler authentication lives in Supabase Vault, not source code or a
-- browser-visible variable. The public route verifies the presented token via
-- the service-role-only function below.
do $$
begin
  if not exists (select 1 from vault.secrets where name = 'news_scheduler_token') then
    perform vault.create_secret(
      encode(extensions.gen_random_bytes(32), 'hex'),
      'news_scheduler_token',
      'Bearer token used only by the Supabase News scheduler'
    );
  end if;
end;
$$;

create or replace function public.verify_news_scheduler_token(p_token text)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1
    from vault.decrypted_secrets
    where name = 'news_scheduler_token'
      and extensions.digest(decrypted_secret, 'sha256') = extensions.digest(p_token, 'sha256')
  );
$$;

revoke all on function public.verify_news_scheduler_token(text) from public, anon, authenticated;
grant execute on function public.verify_news_scheduler_token(text) to service_role;

create extension if not exists pg_cron with schema pg_catalog;
grant usage on schema cron to postgres;
grant all privileges on all tables in schema cron to postgres;
create extension if not exists pg_net;

create or replace function private.dispatch_daily_news_refresh()
returns void
language plpgsql
security definer
set search_path = public, private
as $$
declare
  v_local timestamp := now() at time zone 'Europe/Bucharest';
  v_token text;
begin
  -- Run at 06:05 local time. The hourly schedule handles DST without changing
  -- the database-wide pg_cron timezone.
  if extract(hour from v_local) < 6 or extract(hour from v_local) > 10 then
    return;
  end if;

  -- A published edition for today makes every later hourly trigger a no-op.
  if exists (
    select 1 from public.news_editions
    where edition_date = v_local::date
      and timezone = 'Europe/Bucharest'
      and status = 'published'
  ) then
    return;
  end if;

  select decrypted_secret into v_token
  from vault.decrypted_secrets
  where name = 'news_scheduler_token';

  if v_token is null then
    raise exception 'news_scheduler_token is missing';
  end if;

  perform net.http_post(
    url := 'https://nexaswork.com/api/learn/warm',
    headers := jsonb_build_object(
      'Authorization', 'Bearer ' || v_token,
      'Content-Type', 'application/json'
    ),
    body := jsonb_build_object(
      'scheduler', 'supabase-cron',
      'localDate', v_local::date,
      'timezone', 'Europe/Bucharest'
    ),
    timeout_milliseconds := 10000
  );
end;
$$;

revoke all on function private.dispatch_daily_news_refresh() from public, anon, authenticated;

-- Independent watchdog: terminal state does not depend on an open browser.
create or replace function private.expire_stale_news_work()
returns void
language plpgsql
security definer
set search_path = public, private
as $$
begin
  update public.news_article_jobs
  set status = 'failed',
      stage = 'failed',
      error_code = 'JOB_STALLED',
      error_message = 'Generation stopped reporting progress. Retry to start a fresh attempt.',
      retryable = true,
      finished_at = now(),
      duration_ms = greatest(0, floor(extract(epoch from (now() - started_at)) * 1000)::bigint),
      updated_at = now()
  where status in ('starting', 'running')
    and (deadline_at < now() or heartbeat_at < now() - interval '4 minutes');

  update public.news_editions
  set status = 'failed',
      stage = 'failed',
      errors = errors || jsonb_build_array(jsonb_build_object(
        'code', 'EDITION_STALLED',
        'message', 'The edition stopped reporting progress.',
        'at', now()
      )),
      completed_at = now(),
      duration_ms = greatest(0, floor(extract(epoch from (now() - started_at)) * 1000)::bigint),
      updated_at = now()
  where status in ('starting', 'running')
    and (deadline_at < now() or heartbeat_at < now() - interval '10 minutes');
end;
$$;

revoke all on function private.expire_stale_news_work() from public, anon, authenticated;

do $$
declare
  v_job_id bigint;
begin
  select jobid into v_job_id
  from cron.job
  where jobname = 'nexus-daily-news-refresh';

  if v_job_id is not null then
    perform cron.unschedule(v_job_id);
  end if;

  perform cron.schedule(
    'nexus-daily-news-refresh',
    '5 * * * *',
    'select private.dispatch_daily_news_refresh();'
  );

  select jobid into v_job_id
  from cron.job
  where jobname = 'nexus-news-job-watchdog';

  if v_job_id is not null then
    perform cron.unschedule(v_job_id);
  end if;

  perform cron.schedule(
    'nexus-news-job-watchdog',
    '*/5 * * * *',
    'select private.expire_stale_news_work();'
  );
end;
$$;

notify pgrst, 'reload schema';
