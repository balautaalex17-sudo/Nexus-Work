-- teacher_student_card is an automatically updatable SECURITY DEFINER view.
-- Authenticated users need read access only; write privileges would let a
-- teacher mutate the limited profile columns exposed for their students.
revoke all privileges on table public.teacher_student_card from authenticated;
grant select on table public.teacher_student_card to authenticated;

notify pgrst, 'reload schema';
