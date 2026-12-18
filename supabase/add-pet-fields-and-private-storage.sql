-- Pet profiles and private photo storage (implementation plan, step 3).
-- Run after add-roles-and-mfa.sql. Safe to re-run.
--
-- 1. New pet fields: sex, "birth date is an estimate", photo, and a link to
--    the patient in Provet (set only by a future verified integration,
--    never by the customer).
-- 2. A customer may only edit the listed pet fields: not owner_id, not
--    provet_patient_id. Ownership changes are staff-only.
-- 3. Profile and pet photos become private. The browser gets short-lived
--    signed URLs from the server instead of permanent public links, so a
--    photo can't be found or shared by guessing or keeping its URL.

-- 1. Pet fields -------------------------------------------------------------------

alter table public.pets add column if not exists sex text
  check (sex in ('female', 'male', 'unknown'));
alter table public.pets add column if not exists birth_date_estimated boolean not null default false;
alter table public.pets add column if not exists photo_path text;
alter table public.pets add column if not exists provet_patient_id text;

alter table public.pets drop constraint if exists pets_limits;
alter table public.pets add constraint pets_limits check (
  char_length(name) between 1 and 100
  and char_length(species) between 1 and 50
  and char_length(coalesce(breed, '')) <= 100
  and char_length(coalesce(notes, '')) <= 2000
) not valid;

-- Profile photo: the storage path, signed by the server when shown.
alter table public.profiles add column if not exists avatar_path text;

-- 2. Pet guard ----------------------------------------------------------------------

create or replace function public.guard_pet_write()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  customer_editable constant text[] := array[
    'name', 'species', 'breed', 'dob', 'notes', 'sex', 'birth_date_estimated', 'photo_path'
  ];
begin
  if current_user not in ('anon', 'authenticated') or public.is_staff() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.provet_patient_id is not null then
      raise exception 'Not allowed to set the Provet link' using errcode = '42501';
    end if;
    return new;
  end if;

  if (to_jsonb(new) - customer_editable) is distinct from (to_jsonb(old) - customer_editable) then
    raise exception 'Not allowed to change these pet fields' using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists pets_guard_write on public.pets;
create trigger pets_guard_write
  before insert or update on public.pets
  for each row execute function public.guard_pet_write();
revoke execute on function public.guard_pet_write() from public, anon, authenticated;

-- Profile guard: customers may now set avatar_path (the server writes it
-- with the customer's own session). A foreign path is harmless: signing a
-- URL for it is refused by the storage policies below.
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  customer_editable constant text[] := array[
    'full_name', 'phone', 'address', 'avatar_url', 'avatar_path',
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
revoke execute on function public.guard_profile_update() from public, anon, authenticated;

-- Keep profiles.email in step with the login address after an e-mail
-- change (the sign-up trigger only copies it once).
create or replace function public.sync_profile_email()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end;
$$;
revoke execute on function public.sync_profile_email() from public, anon, authenticated;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (new.email is distinct from old.email)
  execute function public.sync_profile_email();

-- 3. Private storage --------------------------------------------------------------

-- Existing avatar URLs (public links) become storage paths.
update public.profiles
set avatar_path = split_part(split_part(avatar_url, '/object/public/avatars/', 2), '?', 1)
where avatar_path is null and avatar_url like '%/object/public/avatars/%';
update public.profiles set avatar_url = null where avatar_path is not null;

-- Both buckets: private, 3 MB, JPEG/PNG/WebP only (also checked on the
-- server from the file's bytes).
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', false), ('pet-photos', 'pet-photos', false)
on conflict (id) do nothing;
update storage.buckets
set public = false,
    file_size_limit = 3145728,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id in ('avatars', 'pet-photos');

drop policy if exists "avatars_public_read" on storage.objects;
drop policy if exists "avatars_owner_or_staff_read" on storage.objects;
create policy "avatars_owner_or_staff_read" on storage.objects
  for select using (
    bucket_id = 'avatars'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff())
  );

-- Pet photos live at "<owner-id>/<pet-id>.<ext>".
drop policy if exists "pet_photos_owner_or_staff_read" on storage.objects;
drop policy if exists "pet_photos_owner_or_staff_insert" on storage.objects;
drop policy if exists "pet_photos_owner_or_staff_update" on storage.objects;
drop policy if exists "pet_photos_owner_or_staff_delete" on storage.objects;
create policy "pet_photos_owner_or_staff_read" on storage.objects
  for select using (
    bucket_id = 'pet-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff())
  );
create policy "pet_photos_owner_or_staff_insert" on storage.objects
  for insert with check (
    bucket_id = 'pet-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff())
  );
create policy "pet_photos_owner_or_staff_update" on storage.objects
  for update using (
    bucket_id = 'pet-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff())
  );
create policy "pet_photos_owner_or_staff_delete" on storage.objects
  for delete using (
    bucket_id = 'pet-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff())
  );

-- Rollback --------------------------------------------------------------------
--   update storage.buckets set public = true where id = 'avatars';
--   create policy "avatars_public_read" on storage.objects for select using (bucket_id = 'avatars');
--   drop policy "avatars_owner_or_staff_read" on storage.objects;
--   drop policy "pet_photos_owner_or_staff_read" on storage.objects; (and _insert, _update, _delete)
--   drop trigger pets_guard_write on public.pets; drop function public.guard_pet_write();
--   alter table public.pets drop constraint pets_limits;
--   (the new columns can stay; they are unused by the old code)
--   then re-run add-roles-and-mfa.sql section 3 for the old profile guard.
--   Old avatar_url values were cleared; restore them from avatar_path with
--   the public URL prefix if needed.
