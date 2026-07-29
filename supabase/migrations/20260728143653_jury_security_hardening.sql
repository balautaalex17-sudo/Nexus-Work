-- InfoEducatie jury hardening:
-- Registered live as migration version 20260728143653.
-- 1. make every user-facing policy target an explicit Postgres role;
-- 2. remove anonymous EXECUTE from privileged classroom helpers;
-- 3. combine overlapping permissive policies so Postgres evaluates one
--    predicate per action;
-- 4. add the only covering FK index reported by the Supabase advisor.
--
-- `teacher_student_card` deliberately remains a column-scoped
-- security-definer view. A security-invoker view would require granting
-- teachers SELECT access to the whole profiles row, including preferences and
-- native-language data. The current view exposes only four reviewed columns
-- and filters every row through is_my_student(auth.uid()).

-- Untrusted API roles never need to create objects in the exposed schema.
-- This also prevents search_path shadowing for legacy SECURITY DEFINER
-- functions whose path includes `public`.
revoke create on schema public from public, anon, authenticated;

-- Supabase projects can carry explicit role grants in addition to the
-- PostgreSQL PUBLIC grant. Earlier migrations revoked PUBLIC but not the
-- explicit anon grant, so these functions still appeared as anonymous RPCs.
revoke execute on function public.become_teacher() from anon;
revoke execute on function public.current_profile_role() from anon;
revoke execute on function public.is_assigned_to_me(uuid) from anon;
revoke execute on function public.is_class_member(uuid) from anon;
revoke execute on function public.is_my_assignment_submission(uuid) from anon;
revoke execute on function public.is_my_student(uuid) from anon;
revoke execute on function public.join_class_by_code(text) from anon;
revoke execute on function public.owns_class(uuid) from anon;

-- Trigger-only function. It is invoked by auth.users, never through PostgREST.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Classroom policies: one permissive predicate per role + action.
-- ---------------------------------------------------------------------------

drop policy if exists "Teacher manages own classes" on public.classes;
drop policy if exists "Members read their class" on public.classes;

create policy "Authenticated read accessible classes"
  on public.classes for select
  to authenticated
  using (
    teacher_id = (select auth.uid())
    or public.is_class_member(id)
  );

create policy "Teacher inserts own classes"
  on public.classes for insert
  to authenticated
  with check (teacher_id = (select auth.uid()));

create policy "Teacher updates own classes"
  on public.classes for update
  to authenticated
  using (teacher_id = (select auth.uid()))
  with check (teacher_id = (select auth.uid()));

create policy "Teacher deletes own classes"
  on public.classes for delete
  to authenticated
  using (teacher_id = (select auth.uid()));

drop policy if exists "Student reads own memberships" on public.class_members;
drop policy if exists "Student leaves class" on public.class_members;
drop policy if exists "Teacher reads class roster" on public.class_members;
drop policy if exists "Teacher removes members" on public.class_members;

create policy "Authenticated read accessible memberships"
  on public.class_members for select
  to authenticated
  using (
    student_id = (select auth.uid())
    or public.owns_class(class_id)
  );

create policy "Authenticated delete accessible memberships"
  on public.class_members for delete
  to authenticated
  using (
    student_id = (select auth.uid())
    or public.owns_class(class_id)
  );

drop policy if exists "Teacher manages class assignments" on public.assignments;
drop policy if exists "Members read class assignments" on public.assignments;

create policy "Authenticated read accessible assignments"
  on public.assignments for select
  to authenticated
  using (
    public.owns_class(class_id)
    or public.is_class_member(class_id)
  );

create policy "Teacher inserts class assignments"
  on public.assignments for insert
  to authenticated
  with check (public.owns_class(class_id));

create policy "Teacher updates class assignments"
  on public.assignments for update
  to authenticated
  using (public.owns_class(class_id))
  with check (public.owns_class(class_id));

create policy "Teacher deletes class assignments"
  on public.assignments for delete
  to authenticated
  using (public.owns_class(class_id));

-- ---------------------------------------------------------------------------
-- Custom tests and history: combine owner and teacher/student read paths.
-- ---------------------------------------------------------------------------

drop policy if exists "Users can view own custom tests" on public.custom_tests;
drop policy if exists "Students read assigned custom tests" on public.custom_tests;
drop policy if exists "Users can insert own custom tests" on public.custom_tests;
drop policy if exists "Users can update own custom tests" on public.custom_tests;
drop policy if exists "Users can delete own custom tests" on public.custom_tests;

create policy "Authenticated read accessible custom tests"
  on public.custom_tests for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or public.is_assigned_to_me(id)
  );

create policy "Users insert own custom tests"
  on public.custom_tests for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update own custom tests"
  on public.custom_tests for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete own custom tests"
  on public.custom_tests for delete
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "Users can view own history" on public.history;
drop policy if exists "Teachers read student history" on public.history;
drop policy if exists "Teachers read assignment submissions" on public.history;
drop policy if exists "Users can insert own history" on public.history;
drop policy if exists "Users can update own history" on public.history;
drop policy if exists "Users can delete own history" on public.history;

create policy "Authenticated read accessible history"
  on public.history for select
  to authenticated
  using (
    (select auth.uid()) = user_id
    or public.is_my_student(user_id)
    or (
      assignment_id is not null
      and public.is_my_assignment_submission(assignment_id)
    )
  );

create policy "Users insert own history"
  on public.history for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users update own history"
  on public.history for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users delete own history"
  on public.history for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------
-- Existing single-policy tables: narrow the role without changing predicates.
-- ---------------------------------------------------------------------------

alter policy "Users can view own custom drill sets"
  on public.custom_drill_sets to authenticated;
alter policy "Users can insert own custom drill sets"
  on public.custom_drill_sets to authenticated;
alter policy "Users can update own custom drill sets"
  on public.custom_drill_sets to authenticated;
alter policy "Users can delete own custom drill sets"
  on public.custom_drill_sets to authenticated;

alter policy "Authenticated read lemma cache"
  on public.lemma_cache to authenticated;
alter policy "Authenticated read leveled articles"
  on public.leveled_articles to authenticated;

alter policy "listening_audio_meta_service_only"
  on public.listening_audio to service_role;
alter policy "speaking_media_meta_service_only"
  on public.speaking_media to service_role;

alter policy "Users can view own profile"
  on public.profiles to authenticated;
alter policy "Users can insert own profile"
  on public.profiles to authenticated;
alter policy "Users can update own profile"
  on public.profiles to authenticated;

alter policy "Users manage own push subscriptions"
  on public.push_subscriptions to authenticated;

alter policy "Users can view own sessions"
  on public.sessions to authenticated;
alter policy "Users can insert own sessions"
  on public.sessions to authenticated;
alter policy "Users can update own sessions"
  on public.sessions to authenticated;
alter policy "Users can delete own sessions"
  on public.sessions to authenticated;

alter policy "Users can view own study plans"
  on public.study_plans to authenticated;
alter policy "Users can insert own study plans"
  on public.study_plans to authenticated;
alter policy "Users can update own study plans"
  on public.study_plans to authenticated;
alter policy "Users can delete own study plans"
  on public.study_plans to authenticated;

alter policy "Users manage own engagement"
  on public.teaching_engagement to authenticated;
alter policy "Users manage own teaching sessions"
  on public.teaching_sessions to authenticated;
alter policy "Users manage own word knowledge"
  on public.word_knowledge to authenticated;

alter policy "leveled_content_service_insert"
  on storage.objects to service_role;
alter policy "leveled_content_service_update"
  on storage.objects to service_role;
alter policy "listening_audio_service_insert"
  on storage.objects to service_role;
alter policy "listening_audio_service_update"
  on storage.objects to service_role;
alter policy "speaking_media_service_insert"
  on storage.objects to service_role;
alter policy "speaking_media_service_update"
  on storage.objects to service_role;
alter policy "speaking_rec_owner_read"
  on storage.objects to authenticated;
alter policy "speaking_rec_owner_insert"
  on storage.objects to authenticated;
alter policy "speaking_rec_owner_delete"
  on storage.objects to authenticated;

create index if not exists news_article_jobs_requested_by_idx
  on public.news_article_jobs (requested_by);

notify pgrst, 'reload schema';
