-- 0033 — Personal Language Graph: per-user word knowledge (the keystone).
--
-- Created in Phase C (U6) so saving a word from an article persists into a real
-- per-user graph; the SRS scheduling (U7) and coverage/eRVS (U8) ride the same
-- row (the `srs` jsonb is created here, unused until U7), so they need no further
-- migration. All ADDITIVE, RLS-by-user, isolated from exam-prep (the engine never
-- reads this). Idempotent. Applied live via the Supabase MCP and verified.

create table if not exists public.word_knowledge (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  -- The normalized lemma is the per-user unique key; `display` keeps the surface
  -- form as the learner saw it. Real AI lemmatization lands in U7 — until then
  -- the lemma is the lowercased surface form (best effort).
  lemma text not null,
  display text,
  status text not null default 'learning' check (status in ('new', 'learning', 'known')),
  gloss text,
  first_context text,
  source_article_id text,
  srs jsonb not null default '{}'::jsonb,
  times_seen int not null default 1,
  last_seen timestamptz not null default now(),
  created_at timestamptz not null default now(),
  unique (user_id, lemma)
);

create index if not exists word_knowledge_user_status_idx
  on public.word_knowledge (user_id, status);

alter table public.word_knowledge enable row level security;

drop policy if exists "Users manage own word knowledge" on public.word_knowledge;
create policy "Users manage own word knowledge"
  on public.word_knowledge for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
