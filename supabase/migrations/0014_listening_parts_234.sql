-- Listening Parts 2, 3, 4 support: extend history.part check constraint.
-- Completes the four-part Listening paper (sentence completion, multiple
-- matching, interview multiple choice). Audio still lives in the
-- listening-audio Storage bucket, keyed by content hash — no schema change here
-- beyond accepting the three new part values.

alter table public.history
  drop constraint if exists history_part_check;

alter table public.history
  add constraint history_part_check
  check (
    part in (
      'part1','part2','part3','part4','part5','part6','part7',
      'writing_part1','writing_part2',
      'listening_part1','listening_part2','listening_part3','listening_part4'
    )
  );

notify pgrst, 'reload schema';
