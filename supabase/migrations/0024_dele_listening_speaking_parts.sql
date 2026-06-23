-- Widen history_part_check to admit the DELE (Spanish) listening + speaking slugs.
--
-- Phase 6.5 (remainder): DELE gets its own listening task types (opción múltiple,
-- relacionar) and speaking task types (monólogo, descripción de foto) as dedicated
-- slugs — the IELTS vertical-slice playbook, not Cambridge-slug reuse. Each new
-- slug must be admitted by the history.part check or a DELE listening/speaking
-- attempt would grade (an AI call) then fail the INSERT, exactly like the IELTS
-- bug 0021 fixed. This single widen covers BOTH the listening slugs (shipped now)
-- AND the speaking slugs (shipped in the next unit) so no further DB step is
-- needed for DELE speaking. Additive and safe: existing rows keep validating;
-- production is unaffected (the constraint only PERMITS the new slugs). The
-- exam-check constraints already admit DELE_B1/DELE_B2 (migration 0022), so they
-- are unchanged here. Builds on 0023 (DELE reading parts).

alter table public.history
  drop constraint if exists history_part_check;
alter table public.history
  add constraint history_part_check
  check (
    part in (
      'part1', 'part2', 'part3', 'part4', 'part5', 'part6', 'part7',
      'writing_part1', 'writing_part2',
      'listening_part1', 'listening_part2', 'listening_part3', 'listening_part4',
      'speaking_part1', 'speaking_part2', 'speaking_part3', 'speaking_part4',
      'ielts_reading_tfng', 'ielts_reading_headings', 'ielts_reading_completion',
      'ielts_listening_completion', 'ielts_listening_mcq',
      'ielts_speaking_part1', 'ielts_speaking_part2', 'ielts_speaking_part3',
      'dele_reading_matching', 'dele_reading_gapped', 'dele_reading_cloze',
      'dele_listening_mcq', 'dele_listening_matching',
      'dele_speaking_monologo', 'dele_speaking_photo'
    )
  );
