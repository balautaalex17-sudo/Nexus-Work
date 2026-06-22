-- Widen the exam check constraints to admit the IELTS exam codes.
--
-- The shipped IELTS feature could not persist ANY attempt: history_exam_check
-- (set in 0001, re-added in 0006) and profiles_target_exam_check (0017) only
-- permitted the 5 Cambridge codes. The IELTS migration 0020 widened only
-- history_part_check (the part slugs), never the exam check. So every IELTS
-- submit graded the answer (an AI call) and then failed the INSERT with a
-- generic "Could not save the attempt" error, and IELTS could not be set as a
-- target exam in Settings.
--
-- Additive and safe: existing rows all carry Cambridge codes and keep
-- validating; production (Cambridge-only today) is unaffected — the widened
-- constraint only PERMITS the IELTS codes, it never requires them.

alter table public.history
  drop constraint if exists history_exam_check;
alter table public.history
  add constraint history_exam_check
  check (exam in ('KET', 'PET', 'FCE', 'CAE', 'CPE', 'IELTS_A', 'IELTS_GT'));

alter table public.profiles
  drop constraint if exists profiles_target_exam_check;
alter table public.profiles
  add constraint profiles_target_exam_check
  check (
    target_exam is null
    or target_exam in ('KET', 'PET', 'FCE', 'CAE', 'CPE', 'IELTS_A', 'IELTS_GT')
  );
