-- Authentication rate limits are invoked only by the Next.js server.
-- Keeping this RPC callable by anon/authenticated lets external callers create
-- arbitrary counter rows without going through the login form.
revoke execute on function public.consume_auth_quota(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_auth_quota(text, integer, integer)
  to service_role;

alter function public.consume_auth_quota(text, integer, integer)
  set search_path = '';

-- The view intentionally exposes only the four fields a teacher needs and
-- filters through is_my_student(). Anonymous requests can never be teachers,
-- so they should not have a SELECT grant at all.
revoke all on table public.teacher_student_card from public, anon;
grant select on table public.teacher_student_card to authenticated;
