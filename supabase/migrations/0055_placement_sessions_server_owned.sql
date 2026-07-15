-- Apply only after the server-owned placement actions are deployed. Placement
-- JSON contains answer correctness, so browsers must not read or mutate it.
drop policy if exists "Users can view own placement sessions" on public.placement_sessions;
drop policy if exists "Users can insert own placement sessions" on public.placement_sessions;
drop policy if exists "Users can update own placement sessions" on public.placement_sessions;
drop policy if exists "Users can delete own placement sessions" on public.placement_sessions;
