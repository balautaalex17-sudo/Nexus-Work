-- Widen history_part_check to admit the DELE (Spanish) reading task slugs.
--
-- Phase 6.5 / U3a: DELE gets its own reading task types (Tarea de relacionar,
-- completar el texto, rellenar huecos) as dedicated slugs — the IELTS
-- vertical-slice playbook, not Cambridge-slug reuse. Each new slug must be
-- admitted by the history.part check or a DELE reading attempt would grade
-- (an AI call) then fail the INSERT, exactly like the IELTS bug 0021 fixed.
-- Additive and safe: existing rows keep validating; production is unaffected
-- (the constraint only PERMITS the new slugs). Builds on 0020 (IELTS parts).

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
      'dele_reading_matching', 'dele_reading_gapped', 'dele_reading_cloze'
    )
  );
