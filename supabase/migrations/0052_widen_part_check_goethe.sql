-- Widen history_part_check for the six Goethe-Zertifikat task slugs.
-- (0051 widened the exam checks; this admits the goethe_* part values.)

alter table public.history
  drop constraint if exists history_part_check;

alter table public.history
  add constraint history_part_check
  check (part = any (array[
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
    'delf_speaking_monologue', 'delf_speaking_interaction',
    'goethe_reading_mcq', 'goethe_reading_matching',
    'goethe_listening_mcq', 'goethe_listening_matching',
    'goethe_speaking_monolog', 'goethe_speaking_interaction',
    'toefl_reading_mcq', 'toefl_listening_mcq',
    'toefl_speaking_independent', 'toefl_speaking_integrated'
  ]));
