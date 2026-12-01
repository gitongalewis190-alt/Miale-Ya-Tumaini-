-- Miale ya Tumaini · database schema (project "Miale ua tumaini", ref jgnzncnhogxqivqbdqpl, eu-west-1)
-- APPLIED to the live project on 2026-12-01 and tested. This file is the exact record of what was applied. Safe to re-run.
--
-- TESTING SWITCH: public.app_config key 'dev_open_admin' = true makes public.is_admin() true for everyone, so the admin works
-- without signing in and every save is really stored. While it is on, anyone holding the site's public key can edit content and
-- read unapproved comments, unconsented photo rows and the event log through the API. The website still hides them from visitors.
-- To go to production (the LAST step, together with devOpenAdmin:false in config.js):
--     update public.app_config set value = 'false'::jsonb where key = 'dev_open_admin';
-- Nothing else changes: the same policies then require a real admin account.

-- ===== tables =====
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

create table if not exists public.app_config (          -- private: no API access, read only by the functions below
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);
insert into public.app_config (key, value) values ('dev_open_admin', 'true'::jsonb) on conflict (key) do nothing;

create table if not exists public.site_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.media (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('img','audio','video')),
  cat text,
  consent boolean not null default false,
  title text not null default '',
  speaker text not null default '',
  lang text not null default '',
  descr text not null default '',
  path text not null,
  orig_path text,
  mime text,
  size_bytes integer not null default 0,
  dur numeric not null default 0,
  plays integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  name text check (char_length(name) <= 40),
  message text not null check (char_length(message) between 1 and 800),
  signature text check (char_length(signature) <= 200000),
  consent boolean not null default false check (consent),
  approved boolean not null default false,
  created_at timestamptz not null default now(),
  approved_at timestamptz
);

create table if not exists public.events (
  id bigint generated always as identity primary key,
  kind text not null check (char_length(kind) <= 30),
  detail text check (char_length(detail) <= 200),     -- a gift report may hold a donor phone number: personal data
  device_hash text check (char_length(device_hash) <= 80),
  created_at timestamptz not null default now()
);

create table if not exists public.visits (
  id bigint generated always as identity primary key,
  device_hash text check (char_length(device_hash) <= 80),
  device_kind text check (device_kind in ('m','d')),
  lang text check (char_length(lang) <= 8),
  created_at timestamptz not null default now()
);

create table if not exists public.visitor_prefs (
  id bigint generated always as identity primary key,
  device_hash text check (char_length(device_hash) <= 80),
  prefs jsonb not null default '{}'::jsonb check (pg_column_size(prefs) <= 2000),
  created_at timestamptz not null default now()
);

create index if not exists comments_approved_created_idx on public.comments (approved, created_at desc);
create index if not exists events_created_idx on public.events (created_at desc);
create index if not exists events_kind_created_idx on public.events (kind, created_at desc);
create index if not exists visits_created_idx on public.visits (created_at desc);
create index if not exists media_kind_created_idx on public.media (kind, created_at);

-- ===== functions =====
create or replace function public.dev_mode() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select (value)::text = 'true' from public.app_config where key = 'dev_open_admin'), false);
$$;

-- every "admin only" rule asks this: a signed-in admin, or anyone while dev mode is on
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select public.dev_mode() or exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.admin_exists() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins);
$$;

-- the first signed-in account becomes the owner. Works only while no admin exists.
create or replace function public.claim_admin() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Create the account first'; end if;
  if exists (select 1 from public.admins) then return false; end if;
  insert into public.admins (user_id, email) select u.id, u.email from auth.users u where u.id = auth.uid();
  return true;
end $$;

create or replace function public.increment_plays(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.media set plays = plays + 1 where id = p_id and kind = 'audio';
$$;

-- admin reads of comments including the private signature
create or replace function public.admin_comments() returns setof public.comments
language sql stable security definer set search_path = public as $$
  select * from public.comments where public.is_admin() order by created_at desc limit 500;
$$;

-- data management
create or replace function public.purge_events(p_days integer) returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  if p_days is null or p_days < 1 then raise exception 'Give a number of days of 1 or more'; end if;
  delete from public.events where created_at < now() - make_interval(days => p_days);
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.redact_event_phones() returns integer
language plpgsql security definer set search_path = public as $$
declare n integer;
begin
  if not public.is_admin() then raise exception 'Not allowed'; end if;
  update public.events set detail = regexp_replace(detail, '\s·\s[+0-9]{9,14}$', ' · (phone removed)')
   where kind = 'donate' and detail ~ '\s·\s[+0-9]{9,14}$';
  get diagnostics n = row_count;
  return n;
end $$;

-- ===== row level security =====
alter table public.admins enable row level security;          -- no policies: nobody reads it through the API
alter table public.app_config enable row level security;      -- no policies: private
alter table public.site_settings enable row level security;
alter table public.media enable row level security;
alter table public.comments enable row level security;
alter table public.events enable row level security;
alter table public.visits enable row level security;
alter table public.visitor_prefs enable row level security;

drop policy if exists "settings public read" on public.site_settings;
create policy "settings public read" on public.site_settings for select using (true);
drop policy if exists "settings admin write" on public.site_settings;
create policy "settings admin write" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());

-- photos without consent are hidden from the public by the database itself
drop policy if exists "media public read consented" on public.media;
create policy "media public read consented" on public.media for select using (consent = true or public.is_admin());
drop policy if exists "media admin write" on public.media;
create policy "media admin write" on public.media for all using (public.is_admin()) with check (public.is_admin());

-- comments: anyone may send one (it starts hidden); the public reads approved ones; an admin moderates
drop policy if exists "comments visitor insert" on public.comments;
create policy "comments visitor insert" on public.comments for insert with check (approved = false and consent = true and approved_at is null);
drop policy if exists "comments public read approved" on public.comments;
create policy "comments public read approved" on public.comments for select using (approved = true or public.is_admin());
drop policy if exists "comments admin update" on public.comments;
create policy "comments admin update" on public.comments for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "comments admin delete" on public.comments;
create policy "comments admin delete" on public.comments for delete using (public.is_admin());

-- analytics: visitors add rows; an admin reads and cleans
drop policy if exists "events visitor insert" on public.events;
create policy "events visitor insert" on public.events for insert with check (true);
drop policy if exists "events admin read" on public.events;
create policy "events admin read" on public.events for select using (public.is_admin());
drop policy if exists "events admin update" on public.events;
create policy "events admin update" on public.events for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists "events admin delete" on public.events;
create policy "events admin delete" on public.events for delete using (public.is_admin());

drop policy if exists "visits visitor insert" on public.visits;
create policy "visits visitor insert" on public.visits for insert with check (true);
drop policy if exists "visits admin read" on public.visits;
create policy "visits admin read" on public.visits for select using (public.is_admin());
drop policy if exists "visits admin delete" on public.visits;
create policy "visits admin delete" on public.visits for delete using (public.is_admin());

drop policy if exists "prefs visitor insert" on public.visitor_prefs;
create policy "prefs visitor insert" on public.visitor_prefs for insert with check (true);
drop policy if exists "prefs admin read" on public.visitor_prefs;
create policy "prefs admin read" on public.visitor_prefs for select using (public.is_admin());
drop policy if exists "prefs admin delete" on public.visitor_prefs;
create policy "prefs admin delete" on public.visitor_prefs for delete using (public.is_admin());

-- ===== privileges. New projects give the API roles NO table access, so everything is granted on purpose. =====
-- (row level security above still decides which rows each role may touch)
grant usage on schema public to anon, authenticated;
revoke all on public.admins from anon, authenticated;
revoke all on public.app_config from anon, authenticated;
grant select, insert, update, delete on public.site_settings to anon, authenticated;
grant select, insert, update, delete on public.media to anon, authenticated;
grant insert, update, delete on public.comments to anon, authenticated;
revoke select on public.comments from anon, authenticated;
grant select (id, name, message, approved, created_at, approved_at) on public.comments to anon, authenticated;   -- not the signature
grant select, insert, update, delete on public.events to anon, authenticated;
grant select, insert, delete on public.visits to anon, authenticated;
grant select, insert, delete on public.visitor_prefs to anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on functions from anon, authenticated;

-- functions: nothing is callable unless listed. Each one checks is_admin() itself where it should.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.admin_exists() to anon, authenticated;
grant execute on function public.increment_plays(uuid) to anon, authenticated;
grant execute on function public.admin_comments() to anon, authenticated;
grant execute on function public.purge_events(integer) to anon, authenticated;
grant execute on function public.redact_event_phones() to anon, authenticated;
grant execute on function public.claim_admin() to authenticated;

-- ===== storage: one public bucket "media" (50 MB per file, images and audio only) =====
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800,
  array['image/jpeg','image/png','image/webp','image/gif','image/avif',
        'audio/mpeg','audio/mp3','audio/wav','audio/x-wav','audio/mp4','audio/x-m4a','audio/aac','audio/ogg','audio/webm'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "media files admin insert" on storage.objects;
create policy "media files admin insert" on storage.objects for insert with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media files admin update" on storage.objects;
create policy "media files admin update" on storage.objects for update using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media files admin delete" on storage.objects;
create policy "media files admin delete" on storage.objects for delete using (bucket_id = 'media' and public.is_admin());
