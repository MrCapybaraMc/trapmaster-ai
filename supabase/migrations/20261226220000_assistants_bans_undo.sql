-- Beta only. Own assistants of the chat, bans with a reason and an end, hidden
-- built-in schematics, and a journal of changes that lets Owner and HeadAdmin
-- take back what a chosen account did in a chosen time.

create or replace function public.tm_rank(p_user uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select coalesce(max(case role when 'owner' then 4 when 'headadmin' then 3 when 'admin' then 2 when 'trapcreator' then 1 else 0 end), 0)
  from public.user_roles where user_id = p_user;
$$;
revoke all on function public.tm_rank(uuid) from public, anon, authenticated;

-- Bans ------------------------------------------------------------------------
alter table public.account_suspensions add column if not exists reason text not null default '';
alter table public.account_suspensions add column if not exists expires_at timestamptz;

create or replace function public.tm_is_banned(p_user uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.account_suspensions s where s.user_id = p_user and (s.expires_at is null or s.expires_at > now()));
$$;
revoke all on function public.tm_is_banned(uuid) from public, anon, authenticated;

create or replace function public.has_trapmaster_access() returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and not public.tm_is_banned(auth.uid());
$$;
create or replace function public.is_trapmasters_account_suspended() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.tm_is_banned(auth.uid());
$$;
create or replace function public.tm_has_role(p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = any(p_roles))
    and not public.tm_is_banned((select auth.uid()));
$$;

-- Older functions and policies ask this one, so it has to know about bans too.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()) and role in ('admin','headadmin','owner'))
    and not public.tm_is_banned((select auth.uid()));
$$;

-- The banned person sees why and until when.
create or replace function public.tm_my_ban() returns table (reason text, expires_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.reason, s.expires_at from public.account_suspensions s
  where s.user_id = auth.uid() and (s.expires_at is null or s.expires_at > now());
$$;
revoke all on function public.tm_my_ban() from public, anon;
grant execute on function public.tm_my_ban() to authenticated;

create or replace function public.tm_ban_account(p_user uuid, p_reason text, p_days integer default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  if not exists (select 1 from auth.users u where u.id = p_user) then raise exception 'Nie ma takiego konta.'; end if;
  if p_user = auth.uid() then raise exception 'Nie możesz zbanować siebie.'; end if;
  if public.tm_rank(p_user) >= public.tm_rank(auth.uid()) then raise exception 'Nie możesz zbanować osoby z taką samą lub wyższą rangą.'; end if;
  if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Podaj powód bana.'; end if;
  if p_days is not null and p_days not between 1 and 3650 then raise exception 'Nieprawidłowy czas bana.'; end if;
  insert into public.account_suspensions (user_id, suspended_by, suspended_at, reason, expires_at)
  values (p_user, auth.uid(), now(), left(trim(p_reason), 300), now() + make_interval(days => p_days))
  on conflict (user_id) do update set suspended_by = excluded.suspended_by, suspended_at = excluded.suspended_at, reason = excluded.reason, expires_at = excluded.expires_at;
end;
$$;
create or replace function public.tm_unban_account(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  if public.tm_rank(p_user) >= public.tm_rank(auth.uid()) then raise exception 'Nie możesz odbanować osoby z taką samą lub wyższą rangą.'; end if;
  delete from public.account_suspensions where user_id = p_user;
end;
$$;
revoke all on function public.tm_ban_account(uuid, text, integer), public.tm_unban_account(uuid) from public, anon;
grant execute on function public.tm_ban_account(uuid, text, integer), public.tm_unban_account(uuid) to authenticated;

drop function if exists public.tm_admin_accounts(text);
create function public.tm_admin_accounts(p_search text default '')
returns table (user_id uuid, nickname text, email text, created_at timestamptz, roles text[], banned boolean, ban_reason text, ban_until timestamptz, manageable boolean)
language plpgsql stable security definer set search_path = '' as $$
declare v text := lower(trim(coalesce(p_search, ''))); mine integer := public.tm_rank(auth.uid());
begin
  if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  return query
    select u.id, p.nickname::text, u.email::text, u.created_at,
      coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = u.id), '{}'),
      public.tm_is_banned(u.id), s.reason, s.expires_at, u.id <> auth.uid() and public.tm_rank(u.id) < mine
    from auth.users u left join public.profiles p on p.user_id = u.id left join public.account_suspensions s on s.user_id = u.id
    where v = '' or position(v in lower(u.email)) > 0 or position(v in lower(p.nickname)) > 0
    order by u.created_at desc limit 50;
end;
$$;
revoke all on function public.tm_admin_accounts(text) from public, anon;
grant execute on function public.tm_admin_accounts(text) to authenticated;

-- Built-in schematics taken off the library ------------------------------------
create table if not exists public.tm_hidden_files (
  path text primary key check (length(path) between 3 and 200),
  hidden_by uuid references auth.users (id) on delete set null default auth.uid(),
  hidden_at timestamptz not null default now()
);
alter table public.tm_hidden_files enable row level security;
revoke all on public.tm_hidden_files from anon, authenticated;
grant select (path) on public.tm_hidden_files to anon, authenticated;
grant insert (path), delete on public.tm_hidden_files to authenticated;
create policy "Everyone sees which files are off" on public.tm_hidden_files for select to anon, authenticated using (true);
create policy "Staff take files off" on public.tm_hidden_files for insert to authenticated with check ((select public.tm_has_role(array['admin','headadmin','owner'])));
create policy "Staff bring files back" on public.tm_hidden_files for delete to authenticated using ((select public.tm_has_role(array['admin','headadmin','owner'])));

-- Assistants -------------------------------------------------------------------
create table if not exists public.tm_assistants (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 2 and 30),
  description text not null default '' check (length(description) <= 300),
  -- A small picture kept in the row, so a private one never gets a public address.
  picture text check (picture is null or (length(picture) <= 260000 and picture ~ '^data:image/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$')),
  builtin text unique check (builtin in ('soul')),
  audience text not null check (audience in ('owner', 'person', 'everyone', 'creators')),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.tm_assistant_access (
  assistant_id uuid not null references public.tm_assistants (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  granted_by uuid references auth.users (id) on delete set null,
  granted_at timestamptz not null default now(),
  primary key (assistant_id, user_id)
);
create index if not exists tm_assistant_access_user on public.tm_assistant_access (user_id);
alter table public.tm_assistants enable row level security;
alter table public.tm_assistant_access enable row level security;
revoke all on public.tm_assistants, public.tm_assistant_access from anon, authenticated;
insert into public.tm_assistants (name, builtin, audience) values ('Femme Soule', 'soul', 'person') on conflict (builtin) do nothing;

create or replace function public.tm_my_assistants() returns table (id uuid, name text, description text, picture text, builtin text)
language sql stable security definer set search_path = '' as $$
  select a.id, a.name, a.description, a.picture, a.builtin from public.tm_assistants a
  where not public.tm_is_banned((select auth.uid())) and (
    a.audience = 'everyone'
    or public.tm_has_role(array['owner'])
    or (a.audience = 'creators' and public.tm_has_role(array['trapcreator']))
    or (a.audience = 'person' and exists (select 1 from public.tm_assistant_access x where x.assistant_id = a.id and x.user_id = (select auth.uid()))))
  order by a.builtin nulls last, a.created_at limit 40;
$$;
revoke all on function public.tm_my_assistants() from public;
grant execute on function public.tm_my_assistants() to anon, authenticated;

create or replace function public.tm_list_assistants() returns table (id uuid, name text, description text, picture text, builtin text, audience text, people jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  return query select a.id, a.name, a.description, a.picture, a.builtin, a.audience,
      coalesce((select jsonb_agg(jsonb_build_object('id', x.user_id, 'nick', coalesce(p.nickname, '?')) order by p.nickname) from public.tm_assistant_access x left join public.profiles p on p.user_id = x.user_id where x.assistant_id = a.id), '[]'::jsonb)
    from public.tm_assistants a where a.audience <> 'owner' or public.tm_has_role(array['owner']) order by a.builtin nulls last, a.created_at;
end;
$$;

create or replace function public.tm_give_assistant(p_id uuid, p_identifier text) returns text
language plpgsql security definer set search_path = '' as $$
declare v text := lower(trim(coalesce(p_identifier, ''))); who uuid; nick text;
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  if not exists (select 1 from public.tm_assistants a where a.id = p_id and a.audience = 'person') then raise exception 'Tego asystenta nie przydziela się pojedynczym osobom.'; end if;
  select u.id, p.nickname into who, nick from auth.users u left join public.profiles p on p.user_id = u.id
    where v <> '' and (lower(u.email) = v or lower(trim(p.nickname)) = v) limit 1;
  if who is null then raise exception 'Nie ma takiego konta.'; end if;
  insert into public.tm_assistant_access (assistant_id, user_id, granted_by) values (p_id, who, auth.uid()) on conflict do nothing;
  return coalesce(nick, '?');
end;
$$;
create or replace function public.tm_take_assistant(p_id uuid, p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  delete from public.tm_assistant_access where assistant_id = p_id and user_id = p_user;
end;
$$;
-- A null picture keeps the old one, an empty text removes it.
create or replace function public.tm_save_assistant(p_id uuid, p_name text, p_description text, p_picture text, p_audience text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if not public.tm_has_role(array['owner']) then raise exception 'Tylko Owner tworzy asystentów.'; end if;
  if length(trim(coalesce(p_name, ''))) not between 2 and 30 then raise exception 'Nazwa musi mieć od 2 do 30 znaków.'; end if;
  if p_id is null then
    if (select count(*) from public.tm_assistants) >= 40 then raise exception 'Może być najwyżej 40 asystentów.'; end if;
    insert into public.tm_assistants (name, description, picture, audience, created_by)
    values (trim(p_name), left(trim(coalesce(p_description, '')), 300), nullif(p_picture, ''), p_audience, auth.uid()) returning id into v;
    return v;
  end if;
  update public.tm_assistants a set name = trim(p_name), description = left(trim(coalesce(p_description, '')), 300), audience = p_audience,
    picture = case when p_picture is null then a.picture else nullif(p_picture, '') end where a.id = p_id returning a.id into v;
  if v is null then raise exception 'Nie ma takiego asystenta.'; end if;
  return v;
end;
$$;
create or replace function public.tm_delete_assistant(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner']) then raise exception 'Brak uprawnień.'; end if;
  delete from public.tm_assistants where id = p_id and builtin is null;
  if not found then raise exception 'Tego asystenta nie można usunąć.'; end if;
end;
$$;
revoke all on function public.tm_list_assistants(), public.tm_give_assistant(uuid, text), public.tm_take_assistant(uuid, uuid), public.tm_save_assistant(uuid, text, text, text, text), public.tm_delete_assistant(uuid) from public, anon;
grant execute on function public.tm_list_assistants(), public.tm_give_assistant(uuid, text), public.tm_take_assistant(uuid, uuid), public.tm_save_assistant(uuid, text, text, text, text), public.tm_delete_assistant(uuid) to authenticated;

-- Journal ----------------------------------------------------------------------
create table if not exists public.tm_action_log (
  id bigint generated always as identity primary key,
  actor uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default clock_timestamp(),
  table_name text not null,
  op text not null check (op in ('INSERT', 'UPDATE', 'DELETE')),
  row_key jsonb not null,
  old_row jsonb,
  new_row jsonb,
  undone_at timestamptz,
  undone_by uuid references auth.users (id) on delete set null
);
create index if not exists tm_action_log_actor on public.tm_action_log (actor, at);
alter table public.tm_action_log enable row level security;
revoke all on public.tm_action_log from anon, authenticated;

create or replace function public.tm_log_action() returns trigger
language plpgsql security definer set search_path = '' as $$
declare o jsonb; n jsonb; k jsonb;
begin
  if auth.uid() is null then return null; end if;
  if tg_op <> 'INSERT' then o := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then n := to_jsonb(new); end if;
  if tg_op = 'UPDATE' and o - 'updated_at' = n - 'updated_at' then return null; end if;
  select jsonb_object_agg(c, coalesce(o, n) -> c) into k from unnest(tg_argv) c;
  insert into public.tm_action_log (actor, table_name, op, row_key, old_row, new_row) values (auth.uid(), tg_table_name, tg_op, k, o, n);
  return null;
end;
$$;
create or replace function public.tm_guard_banned() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is not null and public.tm_is_banned(auth.uid()) then raise exception 'To konto jest zablokowane.'; end if;
  return new;
end;
$$;
revoke all on function public.tm_log_action(), public.tm_guard_banned() from public, anon, authenticated;

do $do$
declare t text; k text; r record; def text;
begin
  foreach t in array array['traps','trap_reviews','tm_creator_reviews','tm_site_reviews','tm_opinions','forum_posts','trap_proposals','site_proposals','trap_bug_reports','collaboration_applications','recruitment_applications','creator_chat_messages','creator_profiles','profiles','site_texts','tm_events','tm_partners','tm_announcements','site_announcements','tm_trap_notes','support_tickets','tm_admin_replies','user_roles','account_suspensions','tm_assistant_access','tm_hidden_files'] loop
    select string_agg(quote_literal(a.attname), ',') into k from pg_index i join pg_attribute a on a.attrelid = i.indrelid and a.attnum = any(i.indkey) where i.indrelid = ('public.' || t)::regclass and i.indisprimary;
    -- Work done while taking changes back sends no notifications and has no limits.
    for r in select g.tgname, pg_get_triggerdef(g.oid) as d from pg_trigger g join pg_proc p on p.oid = g.tgfoid
      where g.tgrelid = ('public.' || t)::regclass and not g.tgisinternal and p.proname not in ('tm_log_action', 'tm_guard_banned', 'tm_guard_nick', 'tm_sync_admin_users') and pg_get_triggerdef(g.oid) !~ 'tm\.undo' loop
      def := case when r.d ~ ' WHEN \('
        then regexp_replace(r.d, ' WHEN \((.*)\) EXECUTE FUNCTION ', ' WHEN (coalesce(current_setting(''tm.undo'', true), '''') <> ''on'' and (\1)) EXECUTE FUNCTION ')
        else replace(r.d, ' EXECUTE FUNCTION ', ' WHEN (coalesce(current_setting(''tm.undo'', true), '''') <> ''on'') EXECUTE FUNCTION ') end;
      execute format('drop trigger %I on public.%I', r.tgname, t);
      execute def;
    end loop;
    execute format('drop trigger if exists zz_tm_log_action on public.%I', t);
    execute format('create trigger zz_tm_log_action after insert or update or delete on public.%I for each row execute function public.tm_log_action(%s)', t, k);
    if t not in ('user_roles', 'account_suspensions', 'tm_assistant_access') then
      execute format('drop trigger if exists aa_tm_guard_banned on public.%I', t);
      execute format('create trigger aa_tm_guard_banned before insert or update on public.%I for each row execute function public.tm_guard_banned()', t);
    end if;
  end loop;
end;
$do$;

create or replace function public.tm_may_undo(p_user uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  if not public.tm_has_role(array['owner']) and public.tm_rank(p_user) >= 3 then raise exception 'Akcje Ownera i HeadAdminów cofa tylko Owner.'; end if;
end;
$$;
revoke all on function public.tm_may_undo(uuid) from public, anon, authenticated;

create or replace function public.tm_user_actions(p_user uuid, p_from timestamptz, p_to timestamptz)
returns table (id bigint, at timestamptz, table_name text, op text, label text, undone boolean, total bigint)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.tm_may_undo(p_user);
  -- The journal is kept for 90 days.
  delete from public.tm_action_log l where l.at < now() - interval '90 days';
  return query select l.id, l.at, l.table_name, l.op,
      case when l.table_name = 'tm_trap_notes' then '' else left(coalesce(v ->> 'title', v ->> 'nickname', v ->> 'subject', v ->> 'name', v ->> 'role', v ->> 'path', v ->> 'content', v ->> 'body', v ->> 'reason', v ->> 'description', v ->> 'minecraft_username', ''), 90) end,
      l.undone_at is not null, count(*) filter (where l.undone_at is null) over ()
    from public.tm_action_log l cross join lateral (select coalesce(l.new_row, l.old_row) as v) x
    where l.actor = p_user and l.at >= p_from and l.at <= p_to order by l.id desc limit 200;
end;
$$;

create or replace function public.tm_undo_actions(p_user uuid, p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare r record; t text; wh text; cols text; done integer := 0; failed integer := 0; skipped integer := 0; n integer; full_power boolean; why text; pass integer := 0; before integer;
begin
  perform public.tm_may_undo(p_user);
  if p_from is null or p_to is null or p_from >= p_to then raise exception 'Podaj poprawny zakres czasu.'; end if;
  full_power := public.tm_has_role(array['owner']);
  perform set_config('tm.undo', 'on', true);
  -- Rows deleted together with their parent can only come back after it, so what
  -- did not work is tried again for as long as something still changes.
  loop
  pass := pass + 1; before := done; failed := 0; why := null;
  for r in select * from public.tm_action_log l where l.actor = p_user and l.at >= p_from and l.at <= p_to and l.undone_at is null order by l.id desc limit 5000 for update loop
    -- The highest ranks never change by taking something back.
    if r.table_name = 'user_roles' and (r.row_key ->> 'role' = 'owner' or (not full_power and r.row_key ->> 'role' = 'headadmin')) then if pass = 1 then skipped := skipped + 1; end if; continue; end if;
    t := format('public.%I', r.table_name);
    select string_agg(format('x.%1$I = k.%1$I', key), ' and ') into wh from jsonb_object_keys(r.row_key) key;
    begin
      if r.op = 'INSERT' then
        execute format('delete from %1$s x using jsonb_populate_record(null::%1$s, $1) k where %2$s', t, wh) using r.row_key;
      elsif r.op = 'DELETE' then
        execute format('insert into %1$s overriding system value select * from jsonb_populate_record(null::%1$s, $1) on conflict do nothing', t) using r.old_row;
      else
        select string_agg(format('%1$I = o.%1$I', key), ', ') into cols from jsonb_object_keys(r.old_row) key where r.old_row -> key is distinct from r.new_row -> key;
        execute format('update %1$s x set %3$s from jsonb_populate_record(null::%1$s, $2) o, jsonb_populate_record(null::%1$s, $1) k where %2$s', t, wh, cols) using r.row_key, r.old_row;
      end if;
      get diagnostics n = row_count;
      update public.tm_action_log set undone_at = now(), undone_by = auth.uid() where id = r.id;
      if n > 0 then done := done + 1; else skipped := skipped + 1; end if;
    exception when others then failed := failed + 1; why := coalesce(why, r.table_name || ': ' || sqlerrm);
    end;
  end loop;
  exit when failed = 0 or done = before or pass >= 6;
  end loop;
  perform set_config('tm.undo', '', true);
  return jsonb_build_object('done', done, 'skipped', skipped, 'failed', failed, 'why', why);
end;
$$;
revoke all on function public.tm_user_actions(uuid, timestamptz, timestamptz), public.tm_undo_actions(uuid, timestamptz, timestamptz) from public, anon;
grant execute on function public.tm_user_actions(uuid, timestamptz, timestamptz), public.tm_undo_actions(uuid, timestamptz, timestamptz) to authenticated;
