-- 0044 — Vocabulary pipeline tier-1: track explicit-save intent (save_taps, so a
-- single curiosity tap never promotes a word) and when a word actually entered
-- active learning (learning_started_at, so the daily save limit counts real
-- promotions, not passive harvest inserts). ADDITIVE, idempotent. The existing
-- "Users manage own word knowledge" FOR ALL policy already covers these columns —
-- no RLS change needed. Apply live via the Supabase MCP and verify.

alter table public.word_knowledge
  add column if not exists save_taps int not null default 0,
  add column if not exists learning_started_at timestamptz;

-- The daily-save-limit count filters word_knowledge by (user_id, learning_started_at >= today).
create index if not exists word_knowledge_user_learning_started_idx
  on public.word_knowledge (user_id, learning_started_at);

notify pgrst, 'reload schema';
