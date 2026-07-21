-- PostgreSQL treats RETURNS TABLE names as PL/pgSQL variables. Both claim
-- functions also have an `attempt_token` table column, so the unqualified
-- WHERE clauses were ambiguous and every cold article or edition claim failed.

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
    update public.news_article_jobs as claimed_job
    set workflow_run_id = 'starting', updated_at = now()
    where claimed_job.id = v_job.id
      and claimed_job.attempt_token = v_job.attempt_token;
  end if;

  return next;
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

revoke all on function public.request_news_article_job(text, text, uuid, boolean)
  from public, anon, authenticated;
revoke all on function public.begin_news_edition(text, date, text, text, jsonb)
  from public, anon, authenticated;
grant execute on function public.request_news_article_job(text, text, uuid, boolean)
  to service_role;
grant execute on function public.begin_news_edition(text, date, text, text, jsonb)
  to service_role;
