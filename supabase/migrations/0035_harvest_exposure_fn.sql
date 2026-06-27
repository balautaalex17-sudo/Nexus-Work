-- 0035 — Bulk exposure bump for harvest (Phase D / U7).
--
-- Reading an article re-exposes the learner to ~150 words already in their graph.
-- Incrementing times_seen one row at a time would be ~150 round-trips per read, so
-- this does it in ONE statement. SECURITY INVOKER + an explicit auth.uid() filter
-- means a learner can only ever bump their OWN rows (RLS on word_knowledge also
-- applies). ADDITIVE, idempotent (create or replace). Applied live + verified.

create or replace function public.bump_word_exposure(p_lemmas text[])
returns void
language sql
security invoker
set search_path = public
as $$
  update public.word_knowledge
     set times_seen = times_seen + 1,
         last_seen = now()
   where user_id = (select auth.uid())
     and lemma = any(p_lemmas);
$$;

notify pgrst, 'reload schema';
