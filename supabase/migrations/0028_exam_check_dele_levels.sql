-- Spanish DELE full CEFR ladder (Phase 6.x): admit the four new DELE level
-- codes (A1, A2, C1, C2) alongside the existing B1/B2. DELE reuses the existing
-- dele_* task slugs, so history_part_check is unchanged. Applied live via
-- Supabase MCP and verified with pg_get_constraintdef.
alter table public.history drop constraint if exists history_exam_check;
alter table public.history add constraint history_exam_check check (
  exam = any (array[
    'KET','PET','FCE','CAE','CPE',
    'IELTS_A','IELTS_GT',
    'DELE_A1','DELE_A2','DELE_B1','DELE_B2','DELE_C1','DELE_C2',
    'DELF_B1','DELF_B2',
    'TOEFL'
  ])
);

alter table public.profiles drop constraint if exists profiles_target_exam_check;
alter table public.profiles add constraint profiles_target_exam_check check (
  target_exam is null or target_exam = any (array[
    'KET','PET','FCE','CAE','CPE',
    'IELTS_A','IELTS_GT',
    'DELE_A1','DELE_A2','DELE_B1','DELE_B2','DELE_C1','DELE_C2',
    'DELF_B1','DELF_B2',
    'TOEFL'
  ])
);
