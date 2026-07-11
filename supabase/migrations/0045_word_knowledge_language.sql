-- 0045 — Scope the Personal Language Graph by content language. Learn now
-- teaches en/es/fr; without a language column, a Spanish "de" and an English
-- "de"-spelled word (or any cross-language homograph) collide under
-- unique(user_id, lemma), and the Vocabulary tab mixes all languages together.
-- ADDITIVE + idempotent: existing rows default to 'en' (Learn was English-only
-- before the content-language feature shipped 2026-07-01), so no backfill
-- ambiguity. Applied live via the Supabase MCP and verified.

alter table public.word_knowledge
  add column if not exists language text not null default 'en';

alter table public.word_knowledge
  drop constraint if exists word_knowledge_user_id_lemma_key;

alter table public.word_knowledge
  add constraint word_knowledge_user_id_lemma_language_key unique (user_id, lemma, language);

create index if not exists word_knowledge_user_status_language_idx
  on public.word_knowledge (user_id, status, language);

-- bump_word_exposure gains an optional language filter (null = unfiltered, the
-- old behaviour) so a harvest pass only bumps times_seen on rows in the
-- article's own content language.
create or replace function public.bump_word_exposure(p_lemmas text[], p_language text default null)
returns void
language sql
security invoker
set search_path = public
as $$
  update public.word_knowledge
     set times_seen = times_seen + 1,
         last_seen = now()
   where user_id = (select auth.uid())
     and lemma = any(p_lemmas)
     and (p_language is null or language = p_language);
$$;

notify pgrst, 'reload schema';
