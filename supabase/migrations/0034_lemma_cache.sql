-- 0034 — Shared lemmatization cache (Phase D / U7).
--
-- AI lemmatization is the same surface-form -> lemma mapping for every learner,
-- so it is cached ONCE across all users (KTD5: "one lemmatization per unique
-- surface form, ever"), exactly like leveled_articles. Any authenticated user may
-- read; only the service role writes (the server lemmatizer via the admin
-- client). ADDITIVE, idempotent. Applied live via the Supabase MCP and verified.

create table if not exists public.lemma_cache (
  surface text primary key,
  lemma text not null,
  created_at timestamptz not null default now()
);

alter table public.lemma_cache enable row level security;

drop policy if exists "Authenticated read lemma cache" on public.lemma_cache;
create policy "Authenticated read lemma cache"
  on public.lemma_cache for select
  using ((select auth.uid()) is not null);

notify pgrst, 'reload schema';
