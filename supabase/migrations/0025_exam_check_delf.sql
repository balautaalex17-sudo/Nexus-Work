-- Widen the exam-check constraints to admit the DELF (French) exam codes.
--
-- Phase 6.6: DELF_B1 / DELF_B2 are the platform's second non-English exam.
-- history_exam_check (0001/0006/0021/0022) and profiles_target_exam_check (0017/
-- 0022) permit the Cambridge + IELTS + DELE codes; without this widen, every DELF
-- submit would grade (an AI call) then fail the INSERT, and DELF could not be set
-- as a target exam (the exact bug 0021 fixed for IELTS, 0022 for DELE). Additive
-- and safe: existing rows keep validating; production is unaffected (the
-- constraint only PERMITS the new codes). Builds on 0022 (DELE codes).

alter table public.history
  drop constraint if exists history_exam_check;
alter table public.history
  add constraint history_exam_check
  check (
    exam in (
      'KET', 'PET', 'FCE', 'CAE', 'CPE',
      'IELTS_A', 'IELTS_GT',
      'DELE_B1', 'DELE_B2',
      'DELF_B1', 'DELF_B2'
    )
  );

alter table public.profiles
  drop constraint if exists profiles_target_exam_check;
alter table public.profiles
  add constraint profiles_target_exam_check
  check (
    target_exam is null
    or target_exam in (
      'KET', 'PET', 'FCE', 'CAE', 'CPE',
      'IELTS_A', 'IELTS_GT',
      'DELE_B1', 'DELE_B2',
      'DELF_B1', 'DELF_B2'
    )
  );
