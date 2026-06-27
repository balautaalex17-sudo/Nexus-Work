-- 0036 — Web Push subscriptions for Teaching Mode re-engagement (Phase F / U11).
--
-- One row per browser/device push endpoint. RLS-by-user for subscribe/unsubscribe;
-- the hourly dispatch Cron reads all rows via the service role (bypasses RLS). The
-- timezone is captured at subscribe time so the dispatcher can respect quiet hours
-- + the evening streak-at-risk window in the subscriber's own local time.
-- ADDITIVE, idempotent. Applied live via the Supabase MCP + verified.

create table if not exists public.push_subscriptions (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  subscription jsonb not null,
  timezone text,
  sent_today_count int not null default 0,
  sent_day date,
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Users manage own push subscriptions" on public.push_subscriptions;
create policy "Users manage own push subscriptions"
  on public.push_subscriptions for all
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

notify pgrst, 'reload schema';
