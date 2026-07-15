-- Backward-compatible bridge for the schema-first rollout. Keep the deployed
-- browser-client placement flow working until the new server actions are live.
drop policy if exists "Users can view own placement sessions" on public.placement_sessions;
drop policy if exists "Users can insert own placement sessions" on public.placement_sessions;
drop policy if exists "Users can update own placement sessions" on public.placement_sessions;
drop policy if exists "Users can delete own placement sessions" on public.placement_sessions;

create policy "Users can view own placement sessions"
  on public.placement_sessions for select
  using ((select auth.uid()) = user_id);

create policy "Users can insert own placement sessions"
  on public.placement_sessions for insert
  with check ((select auth.uid()) = user_id);

create policy "Users can update own placement sessions"
  on public.placement_sessions for update
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete own placement sessions"
  on public.placement_sessions for delete
  using ((select auth.uid()) = user_id);
