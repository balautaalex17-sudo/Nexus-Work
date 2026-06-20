-- Speaking Parts 3 (collaborative task with an AI peer) & 4 (discussion).
-- Adds the two new part values to history. No new columns or buckets are needed:
-- speaking_feedback, speaking-media, and speaking-recordings already exist (0015),
-- and Parts 3/4 reuse them. The collaborative peer is a transcript role only.

alter table public.history
  drop constraint if exists history_part_check;

alter table public.history
  add constraint history_part_check
  check (
    part in (
      'part1','part2','part3','part4','part5','part6','part7',
      'writing_part1','writing_part2',
      'listening_part1','listening_part2','listening_part3','listening_part4',
      'speaking_part1','speaking_part2','speaking_part3','speaking_part4'
    )
  );

notify pgrst, 'reload schema';
