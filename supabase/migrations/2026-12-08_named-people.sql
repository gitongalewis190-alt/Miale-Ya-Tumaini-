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
