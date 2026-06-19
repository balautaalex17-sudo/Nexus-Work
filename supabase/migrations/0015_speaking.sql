-- Speaking simulator (FCE Parts 1 & 2).
-- Adds the two speaking part values to history, a speaking_feedback column
-- (mirrors writing_feedback), and two Storage buckets with opposite privacy
-- postures:
--   speaking-media       PUBLIC, content-hash keyed: examiner TTS clips +
--                        Part 2 generated photos (reusable across users).
--   speaking-recordings  PRIVATE, per-user: candidate answer audio, needed
--                        for pronunciation grading. Never globally cached.

-- ── history: accept the two new part values ────────────────────────────────────
alter table public.history
  drop constraint if exists history_part_check;

alter table public.history
  add constraint history_part_check
  check (
    part in (
      'part1','part2','part3','part4','part5','part6','part7',
      'writing_part1','writing_part2',
      'listening_part1','listening_part2','listening_part3','listening_part4',
      'speaking_part1','speaking_part2'
    )
  );

-- ── history: graded speaking feedback (4-criterion bands), like writing_feedback ─
alter table public.history
  add column if not exists speaking_feedback jsonb;

-- ── speaking-media: PUBLIC bucket (examiner TTS + Part 2 images) ────────────────
insert into storage.buckets (id, name, public)
values ('speaking-media', 'speaking-media', true)
on conflict (id) do nothing;

drop policy if exists "speaking_media_public_read" on storage.objects;
create policy "speaking_media_public_read"
  on storage.objects for select
  using (bucket_id = 'speaking-media');

drop policy if exists "speaking_media_service_insert" on storage.objects;
create policy "speaking_media_service_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'speaking-media'
    and auth.role() = 'service_role'
  );

drop policy if exists "speaking_media_service_update" on storage.objects;
create policy "speaking_media_service_update"
  on storage.objects for update
  using (
    bucket_id = 'speaking-media'
    and auth.role() = 'service_role'
  );

-- ── speaking-recordings: PRIVATE bucket (candidate audio, per-user RLS) ──────────
-- Object paths are prefixed with the owner's uid: "<uid>/<attempt>/<turn>.webm".
-- A user can read/write only their own prefix; service_role bypasses RLS for the
-- server-side upload + grading reads.
insert into storage.buckets (id, name, public)
values ('speaking-recordings', 'speaking-recordings', false)
on conflict (id) do nothing;

drop policy if exists "speaking_rec_owner_read" on storage.objects;
create policy "speaking_rec_owner_read"
  on storage.objects for select
  using (
    bucket_id = 'speaking-recordings'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "speaking_rec_owner_insert" on storage.objects;
create policy "speaking_rec_owner_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'speaking-recordings'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

drop policy if exists "speaking_rec_owner_delete" on storage.objects;
create policy "speaking_rec_owner_delete"
  on storage.objects for delete
  using (
    bucket_id = 'speaking-recordings'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Optional metadata table for cost/observability on the public media cache,
-- mirroring public.listening_audio (not used for cache logic).
create table if not exists public.speaking_media (
  hash         text        primary key,
  kind         text        not null,            -- 'tts' | 'image'
  model        text        not null,
  char_count   int,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);

alter table public.speaking_media enable row level security;

drop policy if exists "speaking_media_meta_service_only" on public.speaking_media;
create policy "speaking_media_meta_service_only"
  on public.speaking_media
  as restrictive
  using (auth.role() = 'service_role');

notify pgrst, 'reload schema';
