-- Persist the same context-derived grammar shown in Learn and Articles so the
-- Vocabulary view can render it after reload. Existing rows receive an empty
-- object and are normalized to explicit "Not available" values in the app.

alter table public.word_knowledge
  add column if not exists grammar jsonb not null default '{}'::jsonb;

alter table public.word_knowledge
  drop constraint if exists word_knowledge_grammar_object_check;

alter table public.word_knowledge
  add constraint word_knowledge_grammar_object_check
  check (jsonb_typeof(grammar) = 'object');

comment on column public.word_knowledge.grammar is
  'Context-derived part of speech, lemma, and relevant verb or noun morphology.';

notify pgrst, 'reload schema';
