-- Best-effort least-privilege hardening for self-managed databases where the
-- migration role owns pg_net. Managed Supabase owns this extension through
-- supabase_admin and keeps its `net` schema outside the exposed Data API.
revoke all on schema net from public, anon, authenticated;
revoke all privileges on all functions in schema net from public, anon, authenticated;
revoke all privileges on all tables in schema net from public, anon, authenticated;
revoke all privileges on all sequences in schema net from public, anon, authenticated;
