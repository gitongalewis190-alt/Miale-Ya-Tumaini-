-- Miale ya Tumaini · migration 2026-12-07 (master brief). NOT YET APPLIED to the live project.
-- Safe to re-run. Additive only: nothing existing is dropped or loosened. Apply in the Supabase SQL editor, then mirror in supabase/schema.sql (done below this file's header in schema.sql).
-- The site works WITHOUT this migration (it keeps per-file facts in the content row and falls back to the device). What the migration adds:
--   likes and comments on short clips, the private originals bucket, video file types, staff roles, a private staff-contacts table, ARTEN rate limiting.
-- Sign-in is NOT touched. public.dev_mode() / is_admin() are unchanged.

-- ===== a helper that is true ONLY for a real signed-in admin (never true because of dev mode) =====
create or replace function public.is_real_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_real_admin() to anon, authenticated;

-- ===== comments on short clips =====
alter table public.comments add column if not exists short_id text check (char_length(short_id) <= 64);
create index if not exists comments_short_idx on public.comments (short_id) where short_id is not null;
grant select (id, name, message, approved, created_at, approved_at, short_id) on public.comments to anon, authenticated;   -- still not the signature
-- the existing policy "comments visitor insert" (approved = false, consent = true) already covers clip comments; they wait for approval like any other.

-- ===== likes: no sign-in. One row per clip and device. Only the functions below touch the table. =====
create table if not exists public.short_likes (
  short_id text not null check (char_length(short_id) between 1 and 64),
  device_hash text not null check (char_length(device_hash) between 8 and 80),
  created_at timestamptz not null default now(),
  primary key (short_id, device_hash)
);
alter table public.short_likes enable row level security;
drop policy if exists "likes admin read" on public.short_likes;
create policy "likes admin read" on public.short_likes for select using (public.is_admin());
revoke all on public.short_likes from anon, authenticated;
grant select on public.short_likes to authenticated;

create or replace function public.short_like_counts() returns table (short_id text, n bigint)
language sql stable security definer set search_path = public as $$
  select l.short_id, count(*)::bigint from public.short_likes l group by l.short_id;
$$;
create or replace function public.toggle_short_like(p_short text, p_device text) returns table (liked boolean, count bigint)
language plpgsql security definer set search_path = public as $$
declare n integer; was boolean;
begin
  if p_short is null or char_length(p_short) not between 1 and 64 or p_device is null or char_length(p_device) not between 8 and 80 then
    raise exception 'bad input';
  end if;
  delete from public.short_likes where short_id = p_short and device_hash = p_device;
  get diagnostics n = row_count; was := n > 0;
  if not was then insert into public.short_likes (short_id, device_hash) values (p_short, p_device); end if;
  return query select not was, (select count(*) from public.short_likes where short_id = p_short);
end;
$$;
grant execute on function public.short_like_counts() to anon, authenticated;
grant execute on function public.toggle_short_like(text, text) to anon, authenticated;
-- Likes are friendly counts, not votes: without sign-in anyone can make up device codes. Do not treat the numbers as evidence of anything.

-- ===== staff roles (used once sign-in is on) =====
alter table public.admins add column if not exists role text not null default 'admin' check (role in ('admin','editor','comms','finance'));

-- ===== private bucket for ORIGINAL photos (before faces were hidden). Never public. =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('originals', 'originals', false, 15728640, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "originals admin insert" on storage.objects;
create policy "originals admin insert" on storage.objects for insert with check (bucket_id = 'originals' and public.is_admin());
drop policy if exists "originals admin update" on storage.objects;
create policy "originals admin update" on storage.objects for update using (bucket_id = 'originals' and public.is_admin()) with check (bucket_id = 'originals' and public.is_admin());
drop policy if exists "originals admin delete" on storage.objects;
create policy "originals admin delete" on storage.objects for delete using (bucket_id = 'originals' and public.is_admin());
-- READ is for a real admin only. While testing mode is on, nobody can read originals back through the API (the admin keeps its own copy on the device).
drop policy if exists "originals real admin read" on storage.objects;
create policy "originals real admin read" on storage.objects for select using (bucket_id = 'originals' and public.is_real_admin());

-- ===== video file types in the public media bucket (compressed uploads, limits are enforced by the admin screen) =====
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif',
  'audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/mp4','audio/x-m4a','audio/aac','audio/ogg','audio/webm',
  'video/mp4','video/webm','video/quicktime'] where id = 'media';

-- ===== staff contacts for message delivery (email / WhatsApp / SMS). REAL ADMINS ONLY, never readable in testing mode. =====
create table if not exists public.staff_contacts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('email','whatsapp','sms')),
  value text not null check (char_length(value) between 3 and 120),
  label text check (char_length(label) <= 60),
  wants text[] not null default '{briefing}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.staff_contacts enable row level security;
drop policy if exists "staff contacts real admin" on public.staff_contacts;
create policy "staff contacts real admin" on public.staff_contacts for all using (public.is_real_admin()) with check (public.is_real_admin());
revoke all on public.staff_contacts from anon;
grant select, insert, update, delete on public.staff_contacts to authenticated;

-- ===== ARTEN rate limiting (used only by the arten-public / arten-admin functions with the service role) =====
create table if not exists public.arten_hits (
  id bigserial primary key,
  kind text not null,
  device_hash text,
  ip_hash text,
  created_at timestamptz not null default now()
);
create index if not exists arten_hits_idx on public.arten_hits (kind, created_at desc);
alter table public.arten_hits enable row level security;
revoke all on public.arten_hits from anon, authenticated;
create or replace function public.purge_arten_hits() returns void
language sql security definer set search_path = public as $$ delete from public.arten_hits where created_at < now() - interval '2 days'; $$;
revoke execute on function public.purge_arten_hits() from public, anon, authenticated;
