-- 0032 — Teaching Mode foundation: the `mode` seam + session/engagement state +
-- the leveled-article content cache.
--
-- All ADDITIVE. `history.mode` defaults to 'exam' so every existing exam query
-- is behaviour-preserving (exam dashboards filter mode='exam'; teaching reads
-- mode='teaching'). The new tables are RLS-by-user (sessions/engagement) or a
-- shared-read content cache (leveled_articles). Isolated from exam-prep — the
-- engine never reads these; the only data bridge is the shared mistake_log.
-- Idempotent (if not exists / drop policy if exists / on conflict). Applied
-- live via the Supabase MCP and verified before any teaching insert.

-- === 1. The mode seam on history ===
alter table public.history
  add column if not exists mode text not null default 'exam';

alter table public.history drop constraint if exists history_mode_check;
alter table public.history
  add constraint history_mode_check check (mode in ('exam', 'teaching'));

-- === 2. teaching_sessions — per-user session container (the daily loop) ===
create table if not exists public.teaching_sessions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  status text not null default 'active' check (status in ('active', 'completed')),
  topic text,
  article_id text,
  started_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists teaching_sessions_user_idx
  on public.teaching_sessions (user_id, started_at desc);

alter table public.teaching_sessions enable row level security;

drop policy if exists "Users manage own teaching sessions" on public.teaching_sessions;
create policy "Users manage own teaching sessions"
  on public.teaching_sessions for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- === 3. teaching_engagement — per-user streak / goal / freeze state ===
-- Separate from exam-prep's calm attendance strip; this is the aggressive,
-- loss-aversion streak that lives only in /learn.
create table if not exists public.teaching_engagement (
  user_id uuid primary key references auth.users(id) on delete cascade,
  streak_current int not null default 0,
  streak_longest int not null default 0,
  last_active_day date,
  freeze_tokens int not null default 0,
  daily_goal int not null default 1,
  goal_progress int not null default 0,
  goal_day date,
  week_goal_met int not null default 0,
  week_start date,
  notif_prefs jsonb not null default '{}'::jsonb,
  seen_milestones jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.teaching_engagement enable row level security;

drop policy if exists "Users manage own engagement" on public.teaching_engagement;
create policy "Users manage own engagement"
  on public.teaching_engagement for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- === 4. leveled_articles — SHARED content-hash cache of AI-leveled news ===
-- NOT per-user: a leveled article is generated once (keyed by
-- sha256(topic|level|source_url)) and served to every learner. Any
-- authenticated user may read; only the service role writes (the server cache
-- layer via the admin client, which bypasses RLS).
create table if not exists public.leveled_articles (
  id text primary key,
  topic text not null,
  level text not null,
  title text not null,
  source_name text,
  source_url text,
  image_url text,
  body jsonb not null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);

create index if not exists leveled_articles_topic_level_idx
  on public.leveled_articles (topic, level, created_at desc);

alter table public.leveled_articles enable row level security;

drop policy if exists "Authenticated read leveled articles" on public.leveled_articles;
create policy "Authenticated read leveled articles"
  on public.leveled_articles for select
  using ((select auth.uid()) is not null);

-- === 5. leveled-content Storage bucket (news images proxied to our CDN) ===
-- Keeps the strict CSP intact (img-src already allows *.supabase.co); we never
-- hotlink arbitrary news domains. Same pattern as listening-audio.
insert into storage.buckets (id, name, public)
values ('leveled-content', 'leveled-content', true)
on conflict (id) do nothing;

drop policy if exists "leveled_content_public_read" on storage.objects;
create policy "leveled_content_public_read"
  on storage.objects for select
  using (bucket_id = 'leveled-content');

drop policy if exists "leveled_content_service_insert" on storage.objects;
create policy "leveled_content_service_insert"
  on storage.objects for insert
  with check (bucket_id = 'leveled-content' and auth.role() = 'service_role');

drop policy if exists "leveled_content_service_update" on storage.objects;
create policy "leveled_content_service_update"
  on storage.objects for update
  using (bucket_id = 'leveled-content' and auth.role() = 'service_role');

notify pgrst, 'reload schema';
