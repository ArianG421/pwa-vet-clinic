-- Rate limiting for the public API routes (contact form, AI assistant) and
-- staff e-mail sending. Run after fix-access-control.sql. Safe to re-run.
--
-- Fixed-window counters, one row per key and window. The increment is a
-- single upsert, so concurrent requests cannot slip past the limit.
-- Keys are HMAC hashes built by lib/server/rate-limit.ts, so no IP address
-- is stored in readable form.
--
-- Only the server (service_role) can use this: the table has RLS with no
-- policies, and the function's execute right is revoked from end users, so
-- a visitor can neither read nor reset their own counter.

create table if not exists public.rate_limits (
  key text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (key, window_start)
);

alter table public.rate_limits enable row level security;
revoke all on public.rate_limits from anon, authenticated;

create or replace function public.check_rate_limit(p_key text, p_limit int, p_window_seconds int)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_window timestamptz := to_timestamp(
    floor(extract(epoch from now()) / p_window_seconds) * p_window_seconds
  );
  v_count int;
begin
  if p_limit < 1 or p_window_seconds < 1 or char_length(p_key) > 200 then
    raise exception 'Invalid rate limit arguments';
  end if;

  insert into public.rate_limits (key, window_start, count)
  values (p_key, v_window, 1)
  on conflict (key, window_start)
  do update set count = public.rate_limits.count + 1
  returning count into v_count;

  -- Opportunistic cleanup instead of a scheduled job: about 1 call in 100
  -- removes windows older than a day.
  if random() < 0.01 then
    delete from public.rate_limits where window_start < now() - interval '1 day';
  end if;

  return v_count <= p_limit;
end;
$$;

revoke execute on function public.check_rate_limit(text, int, int) from public, anon, authenticated;
grant execute on function public.check_rate_limit(text, int, int) to service_role;

-- Rollback --------------------------------------------------------------------
-- drop function if exists public.check_rate_limit(text, int, int);
-- drop table if exists public.rate_limits;
