-- Miale ya Tumaini · database schema
-- Run once in Supabase > SQL Editor (or apply as a migration). Safe to re-run.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);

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
  detail text check (char_length(detail) <= 200),
  device_hash text,
  created_at timestamptz not null default now()
);

create table if not exists public.visits (
  id bigint generated always as identity primary key,
  device_hash text,
  device_kind text check (device_kind in ('m','d')),
  lang text,
  created_at timestamptz not null default now()
);

create table if not exists public.visitor_prefs (
  id bigint generated always as identity primary key,
  device_hash text,
  prefs jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- helper functions
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

create or replace function public.admin_exists() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins);
$$;

-- the first signed-in account becomes the admin. Works only while no admin exists.
create or replace function public.claim_admin() returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Create the account first'; end if;
  if exists (select 1 from public.admins) then return false; end if;
  insert into public.admins (user_id, email)
  select u.id, u.email from auth.users u where u.id = auth.uid();
  return true;
end $$;

create or replace function public.increment_plays(p_id uuid) returns void
language sql security definer set search_path = public as $$
  update public.media set plays = plays + 1 where id = p_id and kind = 'audio';
$$;

-- row level security
alter table public.admins enable row level security;          -- no policies: only the functions read it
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

-- photos without consent are hidden from the public by this policy
drop policy if exists "media public read consented" on public.media;
create policy "media public read consented" on public.media for select using (consent = true or public.is_admin());
drop policy if exists "media admin write" on public.media;
create policy "media admin write" on public.media for all using (public.is_admin()) with check (public.is_admin());

-- =====================================================================================================
-- PART 2 · access rules for comments, analytics and storage
-- The original file was cut off at this point (mid-statement). This part was rewritten from the rules in
-- JOURNEY.md section 6 and 7 and DATA.md. It was NOT applied by the person who wrote it.
-- BEFORE RUNNING: compare with the live project (Supabase > Authentication > Policies). Each statement is safe to
-- re-run (drop policy if exists, then create).
-- =====================================================================================================

-- comments: anyone may send one, it starts hidden; the public reads only approved ones; only an admin changes or deletes.
drop policy if exists "comments visitor insert" on public.comments;
create policy "comments visitor insert" on public.comments for insert to anon, authenticated
  with check (approved = false and consent = true and approved_at is null);
drop policy if exists "comments public read approved" on public.comments;
create policy "comments public read approved" on public.comments for select to anon, authenticated
  using (approved = true or public.is_admin());
drop policy if exists "comments admin update" on public.comments;
create policy "comments admin update" on public.comments for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
drop policy if exists "comments admin delete" on public.comments;
create policy "comments admin delete" on public.comments for delete to authenticated
  using (public.is_admin());
-- the signature is for admins only: the public role is not allowed to read that column at all
revoke select on public.comments from anon;
grant select (id, name, message, approved, created_at, approved_at) on public.comments to anon;

-- events, visits and visitor preferences: visitors may add rows, only an admin may read them.
-- NOTE: events.detail can now hold a donor's phone number ("Gift sent KSh 1,000 via till . 0712...") when a visitor
-- chooses to add one on the giving card. It is personal data. Keep it admin-read-only and delete old rows (see DATA.md).
drop policy if exists "events visitor insert" on public.events;
create policy "events visitor insert" on public.events for insert to anon, authenticated with check (true);
drop policy if exists "events admin read" on public.events;
create policy "events admin read" on public.events for select to authenticated using (public.is_admin());
drop policy if exists "events admin delete" on public.events;
create policy "events admin delete" on public.events for delete to authenticated using (public.is_admin());

drop policy if exists "visits visitor insert" on public.visits;
create policy "visits visitor insert" on public.visits for insert to anon, authenticated with check (true);
drop policy if exists "visits admin read" on public.visits;
create policy "visits admin read" on public.visits for select to authenticated using (public.is_admin());

drop policy if exists "prefs visitor insert" on public.visitor_prefs;
create policy "prefs visitor insert" on public.visitor_prefs for insert to anon, authenticated with check (true);
drop policy if exists "prefs admin read" on public.visitor_prefs;
create policy "prefs admin read" on public.visitor_prefs for select to authenticated using (public.is_admin());

-- function access: claim_admin only for signed-in users; the three helpers the policies call stay callable
revoke all on function public.claim_admin() from public, anon;
grant execute on function public.claim_admin() to authenticated;
grant execute on function public.is_admin(), public.admin_exists(), public.increment_plays(uuid) to anon, authenticated;

-- storage: one public bucket called media. Anyone can open a file by its address; only an admin can add, change or remove files.
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
drop policy if exists "media files admin insert" on storage.objects;
create policy "media files admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media files admin update" on storage.objects;
create policy "media files admin update" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin()) with check (bucket_id = 'media' and public.is_admin());
drop policy if exists "media files admin delete" on storage.objects;
create policy "media files admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());


-- =====================================================================================================
-- ROUND 5 PROPOSAL · NOT APPLIED · do not run until the owner has reviewed it against the live project.
-- Round 5 keeps gift-report status/notes and retention on the device (localStorage). These two blocks would
-- make them shared and enforce retention in the database. Phone numbers in events.detail are personal data
-- (Kenya Data Protection Act, 2019).
-- =====================================================================================================
-- 1) Gift-report workflow shared between staff (status: new / matched / thanked, plus a private note).
-- create table if not exists public.gift_status (
--   event_id bigint primary key references public.events(id) on delete cascade,
--   status text not null default 'new' check (status in ('new','matched','thanked')),
--   note text check (char_length(note) <= 200),
--   updated_at timestamptz not null default now()
-- );
-- alter table public.gift_status enable row level security;
-- create policy "gift_status admin all" on public.gift_status for all to authenticated using (public.is_admin()) with check (public.is_admin());
--
-- 2) Retention: delete old events, or just blank the phone digits. Admin-only, called from Storage & data.
-- create or replace function public.purge_events(days int, redact_only boolean default false) returns int
-- language plpgsql security definer set search_path = public as $$
-- declare n int;
-- begin
--   if not public.is_admin() then raise exception 'admin only'; end if;
--   if redact_only then
--     update public.events set detail = regexp_replace(detail, '(\+?254|0)[ -]?[17][0-9]{2}[ -]?[0-9]{3}[ -]?[0-9]{3}', '[phone removed]', 'g')
--       where created_at < now() - make_interval(days => days) and detail ~ '[17][0-9]{2}[ -]?[0-9]{3}[ -]?[0-9]{3}';
--   else
--     delete from public.events where created_at < now() - make_interval(days => days);
--   end if;
--   get diagnostics n = row_count; return n;
-- end $$;
-- revoke all on function public.purge_events(int, boolean) from public, anon;
-- grant execute on function public.purge_events(int, boolean) to authenticated;
