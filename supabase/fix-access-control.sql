-- Access-control fixes (implementation plan, step 0).
-- Run after add-profile-details.sql. Safe to re-run.
--
-- Closes three holes that RLS alone did not cover, because RLS decides
-- WHICH ROWS a user may touch but not WHICH COLUMNS or VALUES:
--
--   1. profiles: any signed-in customer could set their own role to 'staff'
--      and get full CRM access to every customer's data.
--   2. appointments: a customer could mark their own appointment
--      'completed' with any amount_charged (auto-awarding loyalty points),
--      create an appointment for someone else's pet, or "cancel" a visit
--      that had already happened.
--   3. contact_messages: anyone could insert directly through the public
--      Supabase API, bypassing /api/contact's validation.
--
-- The column guards are allowlists: a customer may change only the listed
-- columns, so a column added later is protected by default.
--
-- The guards apply only to end-user requests (the API's `anon` and
-- `authenticated` roles). The server (`service_role`) and the SQL editor are
-- not restricted by them.

-- 1. profiles ---------------------------------------------------------------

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
  if current_user in ('anon', 'authenticated') and not public.is_staff() then
    if (to_jsonb(new) - customer_editable) is distinct from (to_jsonb(old) - customer_editable) then
      raise exception 'Not allowed to change these profile fields'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_update on public.profiles;
create trigger profiles_guard_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- 2. appointments -----------------------------------------------------------

create or replace function public.guard_appointment_write()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('anon', 'authenticated') or public.is_staff() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'pending' or new.amount_charged is not null then
      raise exception 'New appointments must be pending, without an amount'
        using errcode = '42501';
    end if;
    if not exists (
      select 1 from public.pets where id = new.pet_id and owner_id = new.owner_id
    ) then
      raise exception 'Pet does not belong to this account'
        using errcode = '42501';
    end if;
    return new;
  end if;

  -- UPDATE: the only customer action is cancelling an upcoming appointment.
  if new.status <> 'cancelled'
     or old.status not in ('pending', 'confirmed')
     or (to_jsonb(new) - 'status') is distinct from (to_jsonb(old) - 'status') then
    raise exception 'Customers can only cancel a pending or confirmed appointment'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists appointments_guard_write on public.appointments;
create trigger appointments_guard_write
  before insert or update on public.appointments
  for each row execute function public.guard_appointment_write();

-- 3. contact_messages -------------------------------------------------------

-- Inserts now go only through /api/contact, which validates and writes with
-- the server-only service-role key (lib/supabase/admin.ts).
drop policy if exists "contact_messages_insert_public" on public.contact_messages;

-- Same limits as the zod schema in app/api/contact/route.ts, enforced in the
-- database too (defense in depth). NOT VALID: applies to new rows without
-- failing on any existing ones.
alter table public.contact_messages drop constraint if exists contact_messages_limits;
alter table public.contact_messages add constraint contact_messages_limits check (
  char_length(name) between 1 and 200
  and char_length(email) between 3 and 320
  and position('@' in email) > 1
  and char_length(message) between 1 and 4000
) not valid;

-- Rollback --------------------------------------------------------------------
-- drop trigger if exists profiles_guard_update on public.profiles;
-- drop function if exists public.guard_profile_update();
-- drop trigger if exists appointments_guard_write on public.appointments;
-- drop function if exists public.guard_appointment_write();
-- alter table public.contact_messages drop constraint if exists contact_messages_limits;
-- create policy "contact_messages_insert_public" on public.contact_messages
--   for insert with check (true);
