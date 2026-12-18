-- Trigger functions are not part of the public API. Run after
-- add-rate-limits.sql. Safe to re-run.
--
-- Postgres grants EXECUTE on new functions to PUBLIC, and Supabase also
-- grants it to anon and authenticated, so every function below is listed by
-- the REST API as /rest/v1/rpc/<name>. These are trigger functions: Postgres
-- refuses to run them outside a trigger, so this is cleanup rather than a
-- hole. It still removes them from the API surface and clears the warnings
-- in Supabase's security advisor.
--
-- Triggers keep working: EXECUTE is checked when a trigger is created, not
-- each time it fires.
--
-- is_staff() is deliberately left alone: the RLS policies call it as the
-- requesting user, so anon and authenticated must be able to execute it. It
-- only says whether the caller is staff.

revoke execute on function public.handle_new_user()            from public, anon, authenticated;
revoke execute on function public.award_points_on_completion() from public, anon, authenticated;
revoke execute on function public.enforce_loyalty_balance()    from public, anon, authenticated;
revoke execute on function public.guard_profile_update()       from public, anon, authenticated;
revoke execute on function public.guard_appointment_write()    from public, anon, authenticated;

-- Rollback --------------------------------------------------------------------
-- grant execute on function public.handle_new_user()            to public, anon, authenticated;
-- grant execute on function public.award_points_on_completion() to public, anon, authenticated;
-- grant execute on function public.enforce_loyalty_balance()    to public, anon, authenticated;
-- grant execute on function public.guard_profile_update()       to public, anon, authenticated;
-- grant execute on function public.guard_appointment_write()    to public, anon, authenticated;
