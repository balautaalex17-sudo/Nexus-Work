-- 0048_audit_log.sql
--
-- Append-only, tamper-evident AUDIT TRAIL for privileged actions (roadmap
-- security item #11): account deletions, role elevations, teacher cross-tenant
-- reads of student data.
--
-- Design:
--  * actor_id has NO foreign key on purpose — the log must survive the actor
--    being deleted (we log account deletions, and the cascade would otherwise
--    erase the evidence).
--  * RLS is ENABLED with ZERO policies = deny-all to anon/authenticated
--    (the api_usage / warm_budget pattern). Only the service_role admin
--    client writes/reads.
--  * A BEFORE UPDATE/DELETE trigger raises unconditionally, so even the
--    service_role cannot mutate or erase rows — strictly append-only.

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid,
  action text not null,
  target_type text,
  target_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.audit_log enable row level security;
-- No policies on purpose: deny-all to client roles; service_role only.

-- Tamper-evidence: block UPDATE and DELETE for every role, service_role included.
create or replace function public.prevent_audit_log_mutation()
returns trigger language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_log is append-only';
end;
$$;

drop trigger if exists audit_log_no_update on public.audit_log;
create trigger audit_log_no_update before update on public.audit_log
  for each row execute function public.prevent_audit_log_mutation();

drop trigger if exists audit_log_no_delete on public.audit_log;
create trigger audit_log_no_delete before delete on public.audit_log
  for each row execute function public.prevent_audit_log_mutation();

create index if not exists audit_log_actor_created_idx on public.audit_log (actor_id, created_at desc);

notify pgrst, 'reload schema';
