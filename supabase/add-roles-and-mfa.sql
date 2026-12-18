-- Roles and MFA (implementation plan, step 2). Run after
-- revoke-trigger-functions.sql. Safe to re-run.
--
-- 1. A third role, 'admin', for the people who build the site and the
--    clinic manager. Admins can do everything staff can, plus manage staff
--    accounts (done by the server, see lib/server/actions/team.ts).
-- 2. Staff powers in the database now require MFA: is_staff() and
--    is_admin() are true only for a session verified with a second factor
--    (JWT claim aal = 'aal2'). A stolen staff password alone gives no more
--    access than a customer account.
-- 3. Accounts can be disabled (profiles.disabled_at). A disabled staff
--    member loses staff powers immediately, and the server also revokes
--    their sessions.
-- 4. Only an admin may change anyone's role or disabled state, and nobody
--    may change their own. Staff can no longer promote themselves or others.

-- 1. Role and disabled state ---------------------------------------------------

alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles
  add constraint profiles_role_check check (role in ('client', 'staff', 'admin'));

alter table public.profiles add column if not exists disabled_at timestamptz;

-- 2. Role checks ------------------------------------------------------------------

-- True when the caller's session was verified with a second factor.
create or replace function public.has_mfa()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(auth.jwt() ->> 'aal', '') = 'aal2';
$$;

create or replace function public.is_staff()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.has_mfa() and exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('staff', 'admin') and disabled_at is null
  );
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select public.has_mfa() and exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and disabled_at is null
  );
$$;

-- 3. Profile guard: role and disabled_at are admin-only -----------------------

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  customer_editable constant text[] := array[
    'full_name', 'phone', 'address', 'avatar_url',
    'emergency_contact_name', 'emergency_contact_phone', 'preferred_contact'
  ];
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;

  if new.role is distinct from old.role or new.disabled_at is distinct from old.disabled_at then
    if not public.is_admin() or new.id = auth.uid() then
      raise exception 'Not allowed to change role or account status'
        using errcode = '42501';
    end if;
  end if;

  if not public.is_staff() then
    if (to_jsonb(new) - customer_editable) is distinct from (to_jsonb(old) - customer_editable) then
      raise exception 'Not allowed to change these profile fields'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

-- 4. Session revocation (server only) -------------------------------------------

-- Deletes every session of a user, so their refresh tokens stop working.
-- Their current access token still expires on its own (default 1 hour), but
-- disabled_at already removes staff powers and the server rejects them.
create or replace function public.revoke_user_sessions(p_user_id uuid)
returns void
language sql
security definer
set search_path = public, auth
as $$
  delete from auth.sessions where user_id = p_user_id;
$$;

revoke execute on function public.revoke_user_sessions(uuid) from public, anon, authenticated;
grant execute on function public.revoke_user_sessions(uuid) to service_role;
revoke execute on function public.guard_profile_update() from public, anon, authenticated;

-- Bootstrap the first admin (run once by hand in the SQL editor, with the
-- person's own e-mail address; they then set up MFA at first login):
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'name@example.com');

-- Rollback --------------------------------------------------------------------
-- Restores the step 0/1 behaviour. Admins become staff first so the old
-- constraint can be re-added.
--   update public.profiles set role = 'staff' where role = 'admin';
--   alter table public.profiles drop constraint profiles_role_check;
--   alter table public.profiles add constraint profiles_role_check check (role in ('client', 'staff'));
--   alter table public.profiles drop column disabled_at;
--   drop function public.revoke_user_sessions(uuid);
--   drop function public.is_admin();
--   create or replace function public.is_staff() returns boolean language sql security definer
--     set search_path = public stable as $$
--     select exists (select 1 from public.profiles where id = auth.uid() and role = 'staff') $$;
--   drop function public.has_mfa();
--   then re-run fix-access-control.sql section 1 and revoke-trigger-functions.sql.
