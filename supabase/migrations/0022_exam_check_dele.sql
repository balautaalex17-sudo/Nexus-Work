-- Widen the exam check constraints to admit the DELE (Spanish) exam codes.
--
-- Phase 6.5: DELE_B1 / DELE_B2 are the first non-English exam. Without this widen,
-- a DELE attempt INSERT (or saving DELE as profiles.target_exam) would be rejected
-- by the check, exactly like the IELTS bug 0021 fixed. Additive and safe: existing
-- rows keep validating; production is unaffected (the constraint only PERMITS the
-- new codes). Builds on 0021 (which added the IELTS codes).

alter table public.history
  drop constraint if exists history_exam_check;
alter table public.history
  add constraint history_exam_check
  check (
    exam in ('KET', 'PET', 'FCE', 'CAE', 'CPE', 'IELTS_A', 'IELTS_GT', 'DELE_B1', 'DELE_B2')
  );

alter table public.profiles
  drop constraint if exists profiles_target_exam_check;
alter table public.profiles
  add constraint profiles_target_exam_check
  check (
    target_exam is null
    or target_exam in ('KET', 'PET', 'FCE', 'CAE', 'CPE', 'IELTS_A', 'IELTS_GT', 'DELE_B1', 'DELE_B2')
  );
