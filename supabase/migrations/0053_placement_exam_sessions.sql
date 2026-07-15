-- Scope every adaptive placement result to the exam it was created for.
-- Legacy sessions used the English-only bank, so FCE is the honest backfill.
alter table public.placement_sessions
  add column if not exists exam text;

update public.placement_sessions
set exam = 'FCE'
where exam is null;

alter table public.placement_sessions
  alter column exam set default 'FCE',
  alter column exam set not null;

alter table public.placement_sessions
  drop constraint if exists placement_sessions_exam_check;

alter table public.placement_sessions
  add constraint placement_sessions_exam_check check (exam in (
    'KET', 'PET', 'FCE', 'CAE', 'CPE',
    'IELTS_A', 'IELTS_GT',
    'DELE_A1', 'DELE_A2', 'DELE_B1', 'DELE_B2', 'DELE_C1', 'DELE_C2',
    'DELF_A1', 'DELF_A2', 'DELF_B1', 'DELF_B2', 'DALF_C1', 'DALF_C2',
    'GOETHE_A1', 'GOETHE_A2', 'GOETHE_B1', 'GOETHE_B2', 'GOETHE_C1', 'GOETHE_C2',
    'TOEFL'
  ));

create index if not exists placement_sessions_user_exam_created_idx
  on public.placement_sessions (user_id, exam, created_at desc);

-- Keep only the newest unfinished session per exam before enforcing the rule.
-- Older duplicate sessions were possible before exam scoping existed.
with ranked as (
  select
    id,
    row_number() over (
      partition by user_id, exam
      order by created_at desc, id desc
    ) as position
  from public.placement_sessions
  where status = 'in_progress'
)
update public.placement_sessions as session
set status = 'abandoned', updated_at = now()
from ranked
where session.id = ranked.id
  and ranked.position > 1;

create unique index if not exists placement_sessions_one_active_idx
  on public.placement_sessions (user_id, exam)
  where status = 'in_progress';
