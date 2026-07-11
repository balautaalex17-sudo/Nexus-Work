-- 0039 — Learn portal: real "most read" tracking on the shared article cache.
--
-- Additive: an `opens` counter on leveled_articles + a single-statement RPC the
-- server bumps when a learner actually opens an article (fired from the reader's
-- client mount, NOT the server render, so Link prefetches never inflate it).
-- SECURITY INVOKER + no UPDATE policy on the table means a direct PostgREST call
-- by an authenticated user updates 0 rows — only the service role (admin client,
-- bypasses RLS) can increment. Execute is revoked from public/anon/authenticated
-- explicitly as belt-and-braces.

alter table public.leveled_articles
  add column if not exists opens integer not null default 0;

create index if not exists leveled_articles_opens_idx
  on public.leveled_articles (topic, level, opens desc);

create or replace function public.increment_article_opens(p_id text)
returns void
language sql
security invoker
set search_path = public
as $$
  update public.leveled_articles set opens = opens + 1 where id = p_id;
$$;

revoke execute on function public.increment_article_opens(text) from public, anon, authenticated;
grant execute on function public.increment_article_opens(text) to service_role;

notify pgrst, 'reload schema';
