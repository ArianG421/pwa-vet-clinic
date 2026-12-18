-- Step 8: audit log and note history in the CRM. Run after add-blog.sql.
-- Safe to re-run.
--
-- 1. public.audit_log: who did what, when and to which object, without
--    sensitive content (no note text, e-mail bodies or health data).
--    - Written only by the server with the secret key (no insert policy for
--      signed-in users), so nobody can forge an entry from the browser.
--    - Append-only: a trigger refuses every UPDATE, for every role.
--    - Readable only by MFA-verified admins.
-- 2. public.crm_notes (exists since schema.sql, unused until now) becomes a
--    note history per customer and pet:
--    - staff read all notes and add notes in their own name;
--    - notes are never edited; the author or an admin can delete one;
--    - a note about a pet must be about that customer's pet;
--    - deleting a staff account keeps their notes (author set to null).
--    Customers never see these notes. They are not a medical record; the
--    clinical record stays in Provet.

-- 1. Audit log ------------------------------------------------------------------

create table if not exists public.audit_log (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_email text,
  action text not null,
  target_type text,
  target_id text,
  details jsonb not null default '{}'::jsonb,
  constraint audit_log_limits check (
    action ~ '^[a-z_]+\.[a-z_]+$'
    and char_length(action) <= 60
    and char_length(coalesce(actor_email, '')) <= 320
    and char_length(coalesce(target_type, '')) <= 40
    and char_length(coalesce(target_id, '')) <= 100
    and pg_column_size(details) <= 4000
  )
);

create index if not exists audit_log_created_idx on public.audit_log (created_at desc);
create index if not exists audit_log_actor_idx on public.audit_log (actor_id, created_at desc);
create index if not exists audit_log_target_idx on public.audit_log (target_type, target_id, created_at desc);

create or replace function public.audit_log_append_only()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  raise exception 'The audit log cannot be changed' using errcode = '42501';
end;
$$;
revoke execute on function public.audit_log_append_only() from public, anon, authenticated;

drop trigger if exists audit_log_no_update on public.audit_log;
create trigger audit_log_no_update before update on public.audit_log
  for each row execute function public.audit_log_append_only();

alter table public.audit_log enable row level security;
drop policy if exists "audit_log_admin_read" on public.audit_log;
create policy "audit_log_admin_read" on public.audit_log
  for select using (public.is_admin());
-- No insert, update or delete policies: signed-in users cannot write here.
revoke insert, update, delete, truncate on public.audit_log from anon, authenticated;

-- 2. Note history ---------------------------------------------------------------

alter table public.crm_notes alter column staff_id drop not null;
alter table public.crm_notes drop constraint if exists crm_notes_staff_id_fkey;
alter table public.crm_notes
  add constraint crm_notes_staff_id_fkey foreign key (staff_id)
  references public.profiles(id) on delete set null;

alter table public.crm_notes drop constraint if exists crm_notes_note_length;
alter table public.crm_notes
  add constraint crm_notes_note_length check (char_length(btrim(note)) between 1 and 4000);

create index if not exists crm_notes_owner_idx on public.crm_notes (owner_id, created_at desc);

-- Sets the author from the session and checks that the pet belongs to the
-- customer, whatever the caller sends.
create or replace function public.prepare_crm_note()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.staff_id := auth.uid();
  new.created_at := now();
  if new.pet_id is not null and not exists (
    select 1 from public.pets where id = new.pet_id and owner_id = new.owner_id
  ) then
    raise exception 'The pet does not belong to this customer' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function public.prepare_crm_note() from public, anon, authenticated;

drop trigger if exists crm_notes_prepare on public.crm_notes;
create trigger crm_notes_prepare before insert on public.crm_notes
  for each row execute function public.prepare_crm_note();

drop policy if exists "crm_notes_staff_only" on public.crm_notes;
drop policy if exists "crm_notes_staff_read" on public.crm_notes;
drop policy if exists "crm_notes_staff_insert" on public.crm_notes;
drop policy if exists "crm_notes_author_or_admin_delete" on public.crm_notes;
create policy "crm_notes_staff_read" on public.crm_notes
  for select using (public.is_staff());
create policy "crm_notes_staff_insert" on public.crm_notes
  for insert with check (public.is_staff());
create policy "crm_notes_author_or_admin_delete" on public.crm_notes
  for delete using (public.is_staff() and (staff_id = auth.uid() or public.is_admin()));
-- No update policy: a note is never edited, only added or deleted.

-- Rollback (run manually if needed) ---------------------------------------------
--   drop policy "crm_notes_staff_read" on public.crm_notes;
--   drop policy "crm_notes_staff_insert" on public.crm_notes;
--   drop policy "crm_notes_author_or_admin_delete" on public.crm_notes;
--   create policy "crm_notes_staff_only" on public.crm_notes
--     for all using (public.is_staff()) with check (public.is_staff());
--   drop trigger crm_notes_prepare on public.crm_notes; drop function public.prepare_crm_note();
--   drop index public.crm_notes_owner_idx;
--   alter table public.crm_notes drop constraint crm_notes_note_length;
--   -- (staff_id stays nullable with on delete set null; restoring "not null"
--   --  needs every note to have an author)
--   drop table public.audit_log;   -- deletes the log itself
--   drop function public.audit_log_append_only();
