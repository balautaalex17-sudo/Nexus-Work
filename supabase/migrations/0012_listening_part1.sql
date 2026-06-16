-- Listening Part 1 support: extend history.part check constraint.
-- Audio is synthesized client-side via the browser SpeechSynthesis API, so no
-- storage bucket is required at this stage.

alter table public.history
  drop constraint if exists history_part_check;

alter table public.history
  add constraint history_part_check
  check (
    part in (
      'part1','part2','part3','part4','part5','part6','part7',
      'writing_part1','writing_part2',
      'listening_part1'
    )
  );

notify pgrst, 'reload schema';
