-- IELTS Reading, Listening & Speaking part slugs (Phase 6.3 + 6.4).
-- Widens history_part_check to admit the new IELTS task-type slugs. Additive
-- only: every existing Cambridge and IELTS-Writing row keeps validating, and no
-- new columns or buckets are needed (objective IELTS parts reuse score/max_score;
-- IELTS speaking reuses speaking_feedback + the speaking-media/-recordings
-- buckets). All 8 slugs are listed up front so each phase (A reading / B
-- listening / C speaking) can ship without its own migration. The constraint
-- only PERMITS the slugs — it never requires them — so rolling back a phase's
-- code does not require rolling back this migration.

alter table public.history
  drop constraint if exists history_part_check;

alter table public.history
  add constraint history_part_check
  check (
    part in (
      'part1','part2','part3','part4','part5','part6','part7',
      'writing_part1','writing_part2',
      'listening_part1','listening_part2','listening_part3','listening_part4',
      'speaking_part1','speaking_part2','speaking_part3','speaking_part4',
      'ielts_reading_tfng','ielts_reading_headings','ielts_reading_completion',
      'ielts_listening_completion','ielts_listening_mcq',
      'ielts_speaking_part1','ielts_speaking_part2','ielts_speaking_part3'
    )
  );

notify pgrst, 'reload schema';
