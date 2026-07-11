-- Cover the 4 unindexed foreign keys flagged by the Supabase performance advisor
create index if not exists assignments_custom_test_id_idx on public.assignments (custom_test_id);
create index if not exists exercise_pool_user_id_idx on public.exercise_pool (user_id);
create index if not exists history_pool_row_id_idx on public.history (pool_row_id);
create index if not exists pool_serves_row_id_idx on public.pool_serves (row_id);

-- Fix auth_rls_initplan: avoid re-evaluating auth.role() per row
drop policy if exists listening_audio_meta_service_only on public.listening_audio;
create policy listening_audio_meta_service_only on public.listening_audio
  for all
  using ((select auth.role()) = 'service_role');

drop policy if exists speaking_media_meta_service_only on public.speaking_media;
create policy speaking_media_meta_service_only on public.speaking_media
  for all
  using ((select auth.role()) = 'service_role');
