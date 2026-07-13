-- Widen the exam check constraints for the Goethe-Zertifikat family (German).
-- Adds GOETHE_A1..GOETHE_C2 to BOTH history_exam_check and
-- profiles_target_exam_check (the IELTS-class bug: widening only the part
-- check leaves every submit failing AFTER the paid AI call).

alter table public.history
  drop constraint if exists history_exam_check;

alter table public.history
  add constraint history_exam_check
  check (exam = any (array[
    'KET', 'PET', 'FCE', 'CAE', 'CPE',
    'IELTS_A', 'IELTS_GT',
    'DELE_A1', 'DELE_A2', 'DELE_B1', 'DELE_B2', 'DELE_C1', 'DELE_C2',
    'DELF_A1', 'DELF_A2', 'DELF_B1', 'DELF_B2', 'DALF_C1', 'DALF_C2',
    'GOETHE_A1', 'GOETHE_A2', 'GOETHE_B1', 'GOETHE_B2', 'GOETHE_C1', 'GOETHE_C2',
    'TOEFL'
  ]));

alter table public.profiles
  drop constraint if exists profiles_target_exam_check;

alter table public.profiles
  add constraint profiles_target_exam_check
  check (target_exam is null or target_exam = any (array[
    'KET', 'PET', 'FCE', 'CAE', 'CPE',
    'IELTS_A', 'IELTS_GT',
    'DELE_A1', 'DELE_A2', 'DELE_B1', 'DELE_B2', 'DELE_C1', 'DELE_C2',
    'DELF_A1', 'DELF_A2', 'DELF_B1', 'DELF_B2', 'DALF_C1', 'DALF_C2',
    'GOETHE_A1', 'GOETHE_A2', 'GOETHE_B1', 'GOETHE_B2', 'GOETHE_C1', 'GOETHE_C2',
    'TOEFL'
  ]));
