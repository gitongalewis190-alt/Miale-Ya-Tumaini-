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

-- =====================================================================================================
-- APPLIED 2026-12-07 (master brief) to the live project and checked as the anon role. Same content as supabase/migrations/2026-12-07_master-brief.sql.
-- =====================================================================================================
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


-- ===== 2026-12-08 Named people sign-in (optional module, OFF by default). Applied to the live project. =====
-- Miale ya Tumaini · 2026-12-08 · Named people sign-in (opt-in) and the private staff activity record.
-- The module is OFF by default (S.flags.people). Nothing here changes the existing sign-in or app_config.dev_open_admin.
-- Everything is reached through the security-definer functions below. The tables have row-level security ON and NO policies,
-- so the public API key can never read a password hash, a session or the activity record directly.
-- Passwords are stored as bcrypt hashes (pgcrypto), never as text. Tokens are random and stored only as a SHA-256 hash.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.staff_people (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 40),
  role text not null default 'editor' check (role in ('owner','editor')),
  pass_hash text not null,
  active boolean not null default true,
  fails int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now(),
  last_in timestamptz
);
create unique index if not exists staff_people_name_uq on public.staff_people (lower(btrim(name))) where active;

create table if not exists public.staff_sessions (
  token_hash text primary key,
  person_id uuid not null references public.staff_people(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '30 days'
);

create table if not exists public.staff_activity (
  id bigserial primary key,
  at timestamptz not null default now(),
  person_id uuid references public.staff_people(id) on delete set null,
  who text not null default '',
  what text not null check (char_length(what) <= 300)
);

alter table public.staff_people   enable row level security;
alter table public.staff_sessions enable row level security;
alter table public.staff_activity enable row level security;
revoke all on public.staff_people, public.staff_sessions, public.staff_activity from anon, authenticated;

-- who is the token's person (null if the token is unknown or expired)
create or replace function public.staff_who(p_token text) returns public.staff_people
language sql stable security definer set search_path = public, extensions as $$
  select p.* from public.staff_sessions s join public.staff_people p on p.id = s.person_id
  where s.token_hash = encode(extensions.digest(coalesce(p_token,''), 'sha256'), 'hex') and s.expires_at > now() and p.active limit 1;
$$;

create or replace function public.staff_new_token(p_person uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare t text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  delete from public.staff_sessions where expires_at < now();
  insert into public.staff_sessions(token_hash, person_id) values (encode(extensions.digest(t, 'sha256'), 'hex'), p_person);
  return t;
end $$;

-- the names to show on the "who is signing in" screen (first names only) and whether anyone is registered yet
create or replace function public.staff_state() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('count', (select count(*) from public.staff_people where active),
    'people', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'role', role) order by created_at) from public.staff_people where active), '[]'::jsonb));
$$;

create or replace function public.staff_register_first(p_name text, p_pass text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare pid uuid;
begin
  if exists (select 1 from public.staff_people where active) then raise exception 'already_set_up'; end if;
  if char_length(btrim(coalesce(p_name,''))) < 2 then raise exception 'name_short'; end if;
  if char_length(coalesce(p_pass,'')) < 6 then raise exception 'pass_short'; end if;
  insert into public.staff_people(name, role, pass_hash) values (btrim(p_name), 'owner', extensions.crypt(p_pass, extensions.gen_salt('bf'))) returning id into pid;
  return jsonb_build_object('token', public.staff_new_token(pid), 'id', pid, 'name', btrim(p_name), 'role', 'owner');
end $$;

create or replace function public.staff_login(p_id uuid, p_pass text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare p public.staff_people;
begin
  select * into p from public.staff_people where id = p_id and active;
  if not found then return jsonb_build_object('error', 'bad_login'); end if;
  if p.locked_until is not null and p.locked_until > now() then return jsonb_build_object('error', 'locked'); end if;
  if p.pass_hash = extensions.crypt(coalesce(p_pass,''), p.pass_hash) then
    update public.staff_people set fails = 0, locked_until = null, last_in = now() where id = p.id;
    return jsonb_build_object('token', public.staff_new_token(p.id), 'id', p.id, 'name', p.name, 'role', p.role);
  end if;
  update public.staff_people set locked_until = case when fails + 1 >= 5 then now() + interval '10 minutes' else null end,
    fails = case when fails + 1 >= 5 then 0 else fails + 1 end where id = p.id;
  -- returned, not raised: a raised error would roll back the failure count
  return jsonb_build_object('error', case when p.fails + 1 >= 5 then 'locked' else 'bad_login' end);
end $$;

create or replace function public.staff_me(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare p public.staff_people;
begin p := public.staff_who(p_token); if p.id is null then return null; end if;
  return jsonb_build_object('id', p.id, 'name', p.name, 'role', p.role); end $$;

create or replace function public.staff_logout(p_token text) returns void
language sql security definer set search_path = public, extensions as $$
  delete from public.staff_sessions where token_hash = encode(extensions.digest(coalesce(p_token,''), 'sha256'), 'hex');
$$;

create or replace function public.staff_add(p_token text, p_name text, p_pass text, p_role text default 'editor') returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare me public.staff_people; pid uuid;
begin
  me := public.staff_who(p_token); if me.id is null or me.role <> 'owner' then raise exception 'owner_only'; end if;
  if char_length(btrim(coalesce(p_name,''))) < 2 then raise exception 'name_short'; end if;
  if char_length(coalesce(p_pass,'')) < 6 then raise exception 'pass_short'; end if;
  if exists (select 1 from public.staff_people where active and lower(btrim(name)) = lower(btrim(p_name))) then raise exception 'name_taken'; end if;
  insert into public.staff_people(name, role, pass_hash) values (btrim(p_name), case when p_role = 'owner' then 'owner' else 'editor' end, extensions.crypt(p_pass, extensions.gen_salt('bf'))) returning id into pid;
  return jsonb_build_object('id', pid);
end $$;

create or replace function public.staff_reset(p_token text, p_id uuid, p_pass text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare me public.staff_people;
begin
  me := public.staff_who(p_token); if me.id is null or me.role <> 'owner' then raise exception 'owner_only'; end if;
  if char_length(coalesce(p_pass,'')) < 6 then raise exception 'pass_short'; end if;
  update public.staff_people set pass_hash = extensions.crypt(p_pass, extensions.gen_salt('bf')), fails = 0, locked_until = null where id = p_id and active;
  delete from public.staff_sessions where person_id = p_id;
end $$;

create or replace function public.staff_remove(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare me public.staff_people;
begin
  me := public.staff_who(p_token); if me.id is null or me.role <> 'owner' then raise exception 'owner_only'; end if;
  if p_id = me.id then raise exception 'not_yourself'; end if;
  update public.staff_people set active = false where id = p_id;
  delete from public.staff_sessions where person_id = p_id;
end $$;

create or replace function public.staff_change_pass(p_token text, p_old text, p_new text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare me public.staff_people;
begin
  me := public.staff_who(p_token); if me.id is null then raise exception 'bad_login'; end if;
  if me.pass_hash <> extensions.crypt(coalesce(p_old,''), me.pass_hash) then raise exception 'bad_old'; end if;
  if char_length(coalesce(p_new,'')) < 6 then raise exception 'pass_short'; end if;
  update public.staff_people set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = me.id;
end $$;

create or replace function public.staff_log(p_token text, p_what text) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare me public.staff_people;
begin
  me := public.staff_who(p_token); if me.id is null then return; end if;
  insert into public.staff_activity(person_id, who, what) values (me.id, me.name, left(coalesce(p_what,''), 300));
  delete from public.staff_activity where at < now() - interval '180 days';
end $$;

create or replace function public.staff_activity_list(p_token text) returns jsonb
language plpgsql stable security definer set search_path = public, extensions as $$
declare me public.staff_people;
begin
  me := public.staff_who(p_token); if me.id is null or me.role <> 'owner' then raise exception 'owner_only'; end if;
  return coalesce((select jsonb_agg(to_jsonb(a)) from (select at, who, what from public.staff_activity order by at desc limit 200) a), '[]'::jsonb);
end $$;

revoke all on function public.staff_who(text), public.staff_new_token(uuid) from public, anon, authenticated;
grant execute on function public.staff_state(), public.staff_register_first(text,text), public.staff_login(uuid,text), public.staff_me(text), public.staff_logout(text),
  public.staff_add(text,text,text,text), public.staff_reset(text,uuid,text), public.staff_remove(text,uuid), public.staff_change_pass(text,text,text),
  public.staff_log(text,text), public.staff_activity_list(text) to anon, authenticated;
