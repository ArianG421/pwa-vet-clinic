-- Blog posts written by staff in the CRM (outside the offer, see K13 in the
-- loggbok). Run after add-offers.sql. Safe to re-run.
--
-- 1. public.posts: posts in Swedish and English with a slug, a short
--    summary, a body in a small Markdown subset (## headings, - lists,
--    **bold**, paragraphs) and an optional cover image. The same table can
--    later carry the advice articles in the portal (plan step 10).
-- 2. Who sees what is decided here, not only in the app:
--    - anyone: published posts;
--    - MFA-verified staff: everything, including drafts.
--    Only MFA-verified staff can create, change or delete posts.
-- 3. post-images: a public bucket (posts are public content), written only
--    by MFA-verified staff, 3 MB, JPEG/PNG/WebP.

-- 1. Table ----------------------------------------------------------------------

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title_sv text not null,
  title_en text not null,
  excerpt_sv text not null default '',
  excerpt_en text not null default '',
  body_sv text not null default '',
  body_en text not null default '',
  image_path text,
  image_alt_sv text,
  image_alt_en text,
  published boolean not null default false,
  published_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_slug check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100),
  constraint posts_limits check (
    char_length(title_sv) between 1 and 160
    and char_length(title_en) between 1 and 160
    and char_length(excerpt_sv) <= 400
    and char_length(excerpt_en) <= 400
    and char_length(body_sv) <= 30000
    and char_length(body_en) <= 30000
    and char_length(coalesce(image_path, '')) <= 200
    and char_length(coalesce(image_alt_sv, '')) <= 200
    and char_length(coalesce(image_alt_en, '')) <= 200
  )
);

create index if not exists posts_published_idx on public.posts (published, published_at desc);

-- Keeps updated_at and created_by honest, and stamps published_at the first
-- time a post is published (staff may also set an earlier date themselves,
-- for posts moved over from the old site).
create or replace function public.touch_post()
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
  if new.published and new.published_at is null then
    new.published_at := now();
  end if;
  return new;
end;
$$;
revoke execute on function public.touch_post() from public, anon, authenticated;

drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before insert or update on public.posts
  for each row execute function public.touch_post();

-- 2. Access ---------------------------------------------------------------------

alter table public.posts enable row level security;

drop policy if exists "posts_read" on public.posts;
drop policy if exists "posts_staff_insert" on public.posts;
drop policy if exists "posts_staff_update" on public.posts;
drop policy if exists "posts_staff_delete" on public.posts;

create policy "posts_read" on public.posts
  for select using (published or public.is_staff());
create policy "posts_staff_insert" on public.posts
  for insert with check (public.is_staff());
create policy "posts_staff_update" on public.posts
  for update using (public.is_staff()) with check (public.is_staff());
create policy "posts_staff_delete" on public.posts
  for delete using (public.is_staff());

-- 3. Image storage --------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('post-images', 'post-images', true)
on conflict (id) do nothing;
update storage.buckets
set public = true,
    file_size_limit = 3145728,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'post-images';

drop policy if exists "post_images_staff_select" on storage.objects;
drop policy if exists "post_images_staff_insert" on storage.objects;
drop policy if exists "post_images_staff_update" on storage.objects;
drop policy if exists "post_images_staff_delete" on storage.objects;
create policy "post_images_staff_select" on storage.objects
  for select using (bucket_id = 'post-images' and public.is_staff());
create policy "post_images_staff_insert" on storage.objects
  for insert with check (bucket_id = 'post-images' and public.is_staff());
create policy "post_images_staff_update" on storage.objects
  for update using (bucket_id = 'post-images' and public.is_staff())
  with check (bucket_id = 'post-images' and public.is_staff());
create policy "post_images_staff_delete" on storage.objects
  for delete using (bucket_id = 'post-images' and public.is_staff());
-- As for offer-images: public files are served by URL without a select
-- policy, and only staff can list the bucket through the API.

-- Rollback (run manually if needed) ---------------------------------------------
--   drop policy "post_images_staff_select" on storage.objects; (and _insert, _update, _delete)
--   -- empty the bucket in the dashboard, then: delete from storage.buckets where id = 'post-images';
--   drop table public.posts;
--   drop function public.touch_post();
