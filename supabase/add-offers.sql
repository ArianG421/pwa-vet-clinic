-- Offers and "deal of the month" (implementation plan, step 4).
-- Run after add-pet-fields-and-private-storage.sql. Safe to re-run.
--
-- 1. public.offers: offers the clinic edits itself in the CRM, in Swedish
--    and English, with a date range, an optional image and an optional link
--    to a service. kind = 'monthly_deal' is the deal of the month.
-- 2. Who sees what is decided here, not only in the app:
--    - anyone: published offers that are running now and not members-only;
--    - signed-in users: also members-only offers;
--    - MFA-verified staff: everything, including drafts and old offers.
--    Only MFA-verified staff can create, change or delete offers.
-- 3. offer-images: a public bucket (offers are public content), written only
--    by MFA-verified staff, 3 MB, JPEG/PNG/WebP.
-- 4. Subscriptions are phased out: customers can no longer activate or
--    change a subscription themselves (the demo checkout, known issue 14).
--    The tables stay, read-only, until the clinic confirms the deal of the
--    month and a later migration drops them.

-- 1. Table ----------------------------------------------------------------------

create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  kind text not null default 'offer' check (kind in ('monthly_deal', 'offer')),
  title_sv text not null,
  title_en text not null,
  body_sv text not null default '',
  body_en text not null default '',
  terms_sv text,
  terms_en text,
  badge_sv text,
  badge_en text,
  service_id uuid references public.services(id) on delete set null,
  image_path text,
  starts_on date not null,
  ends_on date not null,
  members_only boolean not null default false,
  published boolean not null default false,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint offers_dates check (ends_on >= starts_on),
  constraint offers_limits check (
    char_length(title_sv) between 1 and 120
    and char_length(title_en) between 1 and 120
    and char_length(body_sv) <= 2000
    and char_length(body_en) <= 2000
    and char_length(coalesce(terms_sv, '')) <= 1000
    and char_length(coalesce(terms_en, '')) <= 1000
    and char_length(coalesce(badge_sv, '')) <= 30
    and char_length(coalesce(badge_en, '')) <= 30
    and char_length(coalesce(image_path, '')) <= 200
  )
);

create index if not exists offers_window_idx on public.offers (published, starts_on, ends_on);

-- "Today" is the clinic's date, not UTC: a deal that ends on the 31st runs
-- until midnight in Sweden.
create or replace function public.clinic_today()
returns date
language sql
stable
set search_path = public
as $$ select (now() at time zone 'Europe/Stockholm')::date $$;

create or replace function public.touch_offer()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    new.created_by := auth.uid();
  else
    new.created_by := old.created_by;
  end if;
  return new;
end;
$$;
revoke execute on function public.touch_offer() from public, anon, authenticated;

drop trigger if exists offers_touch on public.offers;
create trigger offers_touch before insert or update on public.offers
  for each row execute function public.touch_offer();

-- 2. Access ---------------------------------------------------------------------

alter table public.offers enable row level security;

drop policy if exists "offers_read" on public.offers;
drop policy if exists "offers_staff_insert" on public.offers;
drop policy if exists "offers_staff_update" on public.offers;
drop policy if exists "offers_staff_delete" on public.offers;

create policy "offers_read" on public.offers
  for select using (
    public.is_staff()
    or (
      published
      and public.clinic_today() between starts_on and ends_on
      and (not members_only or auth.uid() is not null)
    )
  );
create policy "offers_staff_insert" on public.offers
  for insert with check (public.is_staff());
create policy "offers_staff_update" on public.offers
  for update using (public.is_staff()) with check (public.is_staff());
create policy "offers_staff_delete" on public.offers
  for delete using (public.is_staff());

-- 3. Image storage --------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('offer-images', 'offer-images', true)
on conflict (id) do nothing;
update storage.buckets
set public = true,
    file_size_limit = 3145728,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'offer-images';

drop policy if exists "offer_images_staff_select" on storage.objects;
drop policy if exists "offer_images_staff_insert" on storage.objects;
drop policy if exists "offer_images_staff_update" on storage.objects;
drop policy if exists "offer_images_staff_delete" on storage.objects;
create policy "offer_images_staff_select" on storage.objects
  for select using (bucket_id = 'offer-images' and public.is_staff());
create policy "offer_images_staff_insert" on storage.objects
  for insert with check (bucket_id = 'offer-images' and public.is_staff());
create policy "offer_images_staff_update" on storage.objects
  for update using (bucket_id = 'offer-images' and public.is_staff())
  with check (bucket_id = 'offer-images' and public.is_staff());
create policy "offer_images_staff_delete" on storage.objects
  for delete using (bucket_id = 'offer-images' and public.is_staff());
-- Public buckets serve files by URL without a select policy. The select
-- policy above is staff-only (removing a file needs it), so nobody else can
-- list the bucket through the API.

-- 4. Subscriptions phase-out ----------------------------------------------------

drop policy if exists "subscriptions_insert_owner_or_staff" on public.subscriptions;
drop policy if exists "subscriptions_update_owner_or_staff" on public.subscriptions;
drop policy if exists "subscriptions_staff_insert" on public.subscriptions;
drop policy if exists "subscriptions_staff_update" on public.subscriptions;
create policy "subscriptions_staff_insert" on public.subscriptions
  for insert with check (public.is_staff());
create policy "subscriptions_staff_update" on public.subscriptions
  for update using (public.is_staff());

-- Rollback (run manually if needed) ---------------------------------------------
--   drop policy "subscriptions_staff_insert" on public.subscriptions;
--   drop policy "subscriptions_staff_update" on public.subscriptions;
--   create policy "subscriptions_insert_owner_or_staff" on public.subscriptions
--     for insert with check (owner_id = auth.uid() or public.is_staff());
--   create policy "subscriptions_update_owner_or_staff" on public.subscriptions
--     for update using (owner_id = auth.uid() or public.is_staff());
--   drop policy "offer_images_staff_select" on storage.objects; (and _insert, _update, _delete)
--   -- empty the bucket in the dashboard, then: delete from storage.buckets where id = 'offer-images';
--   drop table public.offers;
--   drop function public.touch_offer(); drop function public.clinic_today();
