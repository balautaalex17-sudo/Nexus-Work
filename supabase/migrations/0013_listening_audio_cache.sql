-- Audio cache for Listening Part 1.
-- Supersedes the "no storage bucket" note in migration 0012:
-- synthesized mp3 clips are stored once in a public bucket and served
-- from the Supabase CDN. No audio column is added to history.

-- Create the public listening-audio bucket (idempotent)
insert into storage.buckets (id, name, public)
values ('listening-audio', 'listening-audio', true)
on conflict (id) do nothing;

-- Public read: any caller can fetch clips from the CDN
drop policy if exists "listening_audio_public_read" on storage.objects;
create policy "listening_audio_public_read"
  on storage.objects for select
  using (bucket_id = 'listening-audio');

-- Write restricted to service_role (server-side cache uploads only)
drop policy if exists "listening_audio_service_insert" on storage.objects;
create policy "listening_audio_service_insert"
  on storage.objects for insert
  with check (
    bucket_id = 'listening-audio'
    and auth.role() = 'service_role'
  );

drop policy if exists "listening_audio_service_update" on storage.objects;
create policy "listening_audio_service_update"
  on storage.objects for update
  using (
    bucket_id = 'listening-audio'
    and auth.role() = 'service_role'
  );

-- Optional metadata table for cost/observability (not used for cache logic)
create table if not exists public.listening_audio (
  hash        text        primary key,
  voice_id    text        not null,
  model       text        not null,
  char_count  int         not null,
  created_at  timestamptz not null default now(),
  last_used_at timestamptz
);

alter table public.listening_audio enable row level security;

drop policy if exists "listening_audio_meta_service_only" on public.listening_audio;
create policy "listening_audio_meta_service_only"
  on public.listening_audio
  as restrictive
  using (auth.role() = 'service_role');

notify pgrst, 'reload schema';
