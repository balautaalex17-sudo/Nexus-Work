-- Widen history_part_check to admit the DELF (French) task slugs.
--
-- Phase 6.6: DELF gets its own reading/listening/speaking task slugs (the IELTS/
-- DELE vertical-slice playbook, not slug reuse). Each new slug must be admitted by
-- the history.part check or a DELF attempt would grade (an AI call) then fail the
-- INSERT, like the IELTS/DELE bugs 0021-0024 fixed. This single widen covers ALL
-- SIX delf_* slugs — reading (shipped now), listening + speaking (shipped in later
-- units) — so no further DB step is needed for those. Additive and safe: existing
-- rows keep validating; production is unaffected (the constraint only PERMITS the
-- new slugs). The exam-check constraints already admit DELF_B1/DELF_B2 (0025), so
-- they are unchanged here. Builds on 0024 (DELE listening/speaking parts).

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
      'dele_speaking_monologo', 'dele_speaking_photo',
      'delf_reading_mcq', 'delf_reading_matching',
      'delf_listening_mcq', 'delf_listening_matching',
      'delf_speaking_monologue', 'delf_speaking_interaction'
    )
  );
