-- Beta only. Closes the holes found in the audit of 26 December 2026, makes a nick
-- obligatory, lets Owner and HeadAdmin remove Trap Creators and adds "four in a row".

-- New things start closed ----------------------------------------------------------
-- Until now every new table and function was open to guests until somebody closed it.
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public revoke all on functions from anon, authenticated;
alter default privileges for role postgres revoke execute on functions from public;

-- Trigger functions are never called by hand.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as name from pg_proc p where p.pronamespace = 'public'::regnamespace and p.prorettype = 'trigger'::regtype loop
    execute format('revoke all on function %s from public, anon, authenticated', f.name);
  end loop;
end;
$$;
-- Not used by the site, and more talkative than the functions that replaced them.
revoke all on function public.get_trapmasters() from public, anon, authenticated;
revoke all on function public.tm_public_leaderboards() from public, anon, authenticated;
revoke all on function public.tm_notify_roles(text[],text,text,text,text) from public, anon, authenticated;
revoke all on function public.tm_ttt_play(integer) from public, anon, authenticated;

-- Tables -----------------------------------------------------------------------------
-- Someone who got a gift could read the e-mail of the buyer.
revoke select, insert on public.orders from authenticated;
grant select (id, user_id, minecraft_nick, package_type, price_m, status, created_at, command_copied_at, approved_at, expires_at, recipient_user_id, recipient_minecraft_nick, buyer_message, is_gift, donation_amount_m) on public.orders to authenticated;
revoke select on public.gifts from authenticated;
grant select (id, user_id, days, created_at, expires_at, status) on public.gifts to authenticated;

-- Posts go through create_forum_post, so nobody can sign one with a foreign nick.
revoke insert on public.forum_posts from authenticated;
-- Events and visits are written by functions only, so the rankings cannot be inflated.
revoke insert on public.tm_download_events, public.trap_views, public.tm_search_events, public.tm_notifications, public.tm_admin_activity from authenticated;
revoke insert on public.site_visits from anon, authenticated;
-- Ranks and bans change through functions that protect the Owner and the staff.
revoke insert, update, delete on public.admin_users, public.account_suspensions from authenticated;
revoke insert on public.tm_youtube_reward_submissions from authenticated;
grant insert (user_id, proof_url) on public.tm_youtube_reward_submissions to authenticated;

-- Cards of former creators are not public.
revoke select on public.creator_profiles from anon;
do $$
declare p record;
begin
  for p in select policyname, tablename from pg_policies where schemaname = 'public' and cmd = 'SELECT' and tablename in ('creator_profiles', 'traps') loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end;
$$;
create policy "TM own card or managers" on public.creator_profiles for select to authenticated
using (user_id = (select auth.uid()) or (select public.tm_has_role(array['headadmin','owner'])));

-- Drafts are visible only to their author and the staff.
create policy "TM published traps" on public.traps for select to authenticated
using (
  (select public.has_trapmaster_access())
  and (published or created_by = (select auth.uid()) or author_user_id = (select auth.uid()) or (select public.tm_has_role(array['admin','headadmin','owner'])))
  and (collection <> 'backup' or coalesce((select s.uses_puller from public.tm_user_settings s where s.user_id = (select auth.uid())), false) = false)
);

-- A picture from a foreign server would tell its owner who looks at it.
alter table public.profiles drop constraint if exists profiles_avatar_url_safe;
alter table public.profiles add constraint profiles_avatar_url_safe check (avatar_url is null or avatar_url ~ '^(https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/|https://mc-heads\.net/|/[^/])') not valid;
alter table public.creator_profiles drop constraint if exists creator_profiles_avatar_url_safe;
alter table public.creator_profiles add constraint creator_profiles_avatar_url_safe check (avatar_url is null or avatar_url ~ '^(https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/|https://mc-heads\.net/|/[^/])') not valid;

-- Bans work in the database ------------------------------------------------------------
create or replace function public.has_trapmaster_access()
returns boolean language sql stable security definer set search_path = ''
as $$
  select auth.uid() is not null and not exists (select 1 from public.account_suspensions s where s.user_id = auth.uid());
$$;
create or replace function public.tm_has_role(p_roles text[])
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and r.role = any(p_roles))
    and not exists (select 1 from public.account_suspensions s where s.user_id = (select auth.uid()));
$$;

-- Files ---------------------------------------------------------------------------------
do $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects' and cmd = 'SELECT' and (qual ilike '%trap-files%' or qual ilike '%trap-schematics%') loop
    execute format('drop policy %I on storage.objects', p.policyname);
  end loop;
end;
$$;
create policy "TM accounts read trap files" on storage.objects for select to authenticated
using (bucket_id in ('trap-files', 'trap-schematics') and (select public.has_trapmaster_access()));

-- The bucket for pictures of accounts was missing, so uploads always failed.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 3145728, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "TM own avatar" on storage.objects;
create policy "TM own avatar" on storage.objects for all to authenticated
using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text)
with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.has_trapmaster_access()));

-- What people send in ---------------------------------------------------------------------
-- The first status is always ours, and nobody can flood the staff.
create or replace function public.tm_guard_insert()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare n integer;
begin
  if auth.uid() is null then return new; end if;
  new.created_at := now();
  new.status := tg_argv[0];
  execute format('select count(*) from %I.%I where user_id = $1 and created_at > now() - interval ''10 minutes''', tg_table_schema, tg_table_name) into n using auth.uid();
  if n >= 5 then raise exception 'Za dużo zgłoszeń naraz. Spróbuj za kilka minut.'; end if;
  return new;
end;
$$;
revoke all on function public.tm_guard_insert() from public, anon, authenticated;
do $$
declare t text[];
begin
  foreach t slice 1 in array array[['collaboration_applications','pending'],['recruitment_applications','pending'],['site_proposals','pending'],['trap_proposals','pending'],['tm_youtube_reward_submissions','pending'],['support_tickets','open'],['trap_bug_reports','open']] loop
    execute format('drop trigger if exists aa_tm_guard_insert on public.%I', t[1]);
    execute format('create trigger aa_tm_guard_insert before insert on public.%I for each row execute function public.tm_guard_insert(%L)', t[1], t[2]);
  end loop;
end;
$$;

create or replace function public.create_forum_post(p_content text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_id uuid; v_nick text; v_avatar text;
begin
  if not public.has_trapmaster_access() then raise exception 'Musisz się zalogować.'; end if;
  if char_length(trim(coalesce(p_content, ''))) not between 1 and 2000 then raise exception 'Wiadomość musi mieć od 1 do 2000 znaków.'; end if;
  if (select count(*) from public.forum_posts f where f.user_id = auth.uid() and f.created_at > now() - interval '1 minute') >= 5 then raise exception 'Za szybko. Poczekaj chwilę.'; end if;
  select public.tm_public_nick(p.nickname, p.minecraft_nick), p.avatar_url into v_nick, v_avatar from public.profiles p where p.user_id = auth.uid();
  insert into public.forum_posts(user_id, author_name, author_avatar_url, content) values (auth.uid(), left(coalesce(v_nick, 'Gracz'), 32), v_avatar, trim(p_content)) returning id into v_id;
  return v_id;
end;
$$;
revoke all on function public.create_forum_post(text) from public, anon;
grant execute on function public.create_forum_post(text) to authenticated;

create or replace function public.track_site_visit(p_session_id uuid, p_route text default '/')
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if p_session_id is null then raise exception 'Brak identyfikatora sesji.'; end if;
  insert into public.site_visits (session_id, route) values (p_session_id, left(coalesce(nullif(trim(p_route), ''), '/'), 100)) on conflict (session_id) do nothing;
  return found;
end;
$$;
revoke all on function public.track_site_visit(uuid,text) from public;
grant execute on function public.track_site_visit(uuid,text) to anon, authenticated;

create or replace function public.tm_record_trap_download(p_trap_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  if not public.has_trapmaster_access() then raise exception 'Zaloguj się, aby pobierać schematy.'; end if;
  if not exists (select 1 from public.traps t where t.id = p_trap_id and t.published and (t.collection <> 'backup' or public.tm_has_role(array['admin','headadmin','owner']))) then
    raise exception 'Nie znaleziono dostępnego schematu.';
  end if;
  -- Clicking again and again is still one download.
  if exists (select 1 from public.tm_download_events d where d.user_id = me and d.trap_id = p_trap_id and d.downloaded_at > now() - interval '10 minutes') then return; end if;
  insert into public.tm_download_events(user_id, trap_id) values (me, p_trap_id);
  insert into public.trap_views(user_id, trap_id) values (me, p_trap_id);
end;
$$;
revoke all on function public.tm_record_trap_download(uuid) from public, anon;
grant execute on function public.tm_record_trap_download(uuid) to authenticated;

-- How many people run the site is not a public number.
create or replace function public.tm_public_stats()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'total_accounts', (select count(*) from auth.users),
    'site_visits', (select count(distinct session_key) from public.tm_page_views),
    'page_views', (select count(*) from public.tm_page_views),
    'total_downloads', (select count(*) from public.tm_download_events),
    'trapcreators', (select count(distinct user_id) from public.user_roles where role = 'trapcreator'),
    'traps', (select count(*) from public.traps where published));
$$;
revoke all on function public.tm_public_stats() from public;
grant execute on function public.tm_public_stats() to anon, authenticated;

-- Ranks -------------------------------------------------------------------------------------
-- There are two lists of the staff. Taking a rank away in one left it in the other,
-- so a former admin could keep access. Now they follow each other.
create or replace function public.tm_sync_admin_users()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare who uuid := case when tg_op = 'DELETE' then old.user_id else new.user_id end; best text;
begin
  if pg_trigger_depth() = 1 then
    select r.role into best from public.user_roles r where r.user_id = who and r.role in ('owner','headadmin','admin') order by array_position(array['owner','headadmin','admin'], r.role) limit 1;
    if best is null then delete from public.admin_users a where a.user_id = who;
    else insert into public.admin_users(user_id, role) values (who, best) on conflict (user_id) do update set role = excluded.role where public.admin_users.role <> excluded.role;
    end if;
  end if;
  -- Every change of a rank stays in the history that the Owner sees.
  if exists (select 1 from auth.users u where u.id = who) then
    insert into public.tm_account_security_audit(target_user_id, actor_user_id, action, details)
    values (who, auth.uid(), case when tg_op = 'DELETE' then 'role_revoked' else 'role_granted' end, jsonb_build_object('role', case when tg_op = 'DELETE' then old.role else new.role end));
  end if;
  return null;
end;
$$;
create or replace function public.tm_sync_user_roles()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare who uuid := case when tg_op = 'DELETE' then old.user_id else new.user_id end;
begin
  if pg_trigger_depth() > 1 then return null; end if;
  delete from public.user_roles r where r.user_id = who and r.role in ('owner','headadmin','admin') and (tg_op = 'DELETE' or r.role <> new.role);
  if tg_op <> 'DELETE' then insert into public.user_roles(user_id, role, granted_by) values (who, new.role, auth.uid()) on conflict do nothing; end if;
  return null;
end;
$$;
revoke all on function public.tm_sync_admin_users() from public, anon, authenticated;
revoke all on function public.tm_sync_user_roles() from public, anon, authenticated;
drop trigger if exists tm_sync_admin_users on public.user_roles;
create trigger tm_sync_admin_users after insert or delete on public.user_roles for each row execute function public.tm_sync_admin_users();
drop trigger if exists tm_sync_user_roles on public.admin_users;
create trigger tm_sync_user_roles after insert or update or delete on public.admin_users for each row execute function public.tm_sync_user_roles();

create or replace function public.tm_revoke_role(p_user_id uuid, p_role text)
returns void language plpgsql security definer set search_path = ''
as $$
declare is_owner boolean := public.tm_has_role(array['owner']);
begin
  if not is_owner and not public.tm_has_role(array['headadmin']) then raise exception 'Brak uprawnień.'; end if;
  if p_role = 'owner' then raise exception 'Tej rangi nie można odebrać.'; end if;
  if p_role = 'headadmin' and not is_owner then raise exception 'Tylko Owner może odebrać tę rangę.'; end if;
  if p_user_id = auth.uid() and p_role in ('headadmin', 'admin') then raise exception 'Nie możesz odebrać tej rangi samemu sobie.'; end if;
  if not is_owner and p_user_id <> auth.uid() and exists (select 1 from public.user_roles r where r.user_id = p_user_id and r.role in ('owner', 'headadmin')) then
    raise exception 'Rangi Ownera i HeadAdminów zmienia tylko Owner.';
  end if;
  delete from public.user_roles where user_id = p_user_id and (role = p_role or (p_role = 'trapcreator' and role = 'trapmasters'));
end;
$$;
revoke all on function public.tm_revoke_role(uuid,text) from public, anon;
grant execute on function public.tm_revoke_role(uuid,text) to authenticated;

-- It answered "no such account" before it checked the rank, so anybody could test
-- whether an e-mail has an account here.
create or replace function public.tm_revoke_role_by_identifier(p_identifier text, p_role text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare target uuid; matches integer; v text := lower(trim(coalesce(p_identifier, '')));
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  if v = '' then raise exception 'Podaj e-mail lub nick konta.'; end if;
  if position('@' in v) > 1 then select count(*), (array_agg(id))[1] into matches, target from auth.users where lower(email) = v;
  else select count(*), (array_agg(user_id))[1] into matches, target from public.profiles where lower(trim(nickname)) = v;
  end if;
  if matches = 0 then raise exception 'Nie znaleziono konta.'; end if;
  if matches > 1 then raise exception 'Kilka kont ma ten nick. Podaj e-mail.'; end if;
  perform public.tm_revoke_role(target, p_role);
  return true;
end;
$$;
revoke all on function public.tm_revoke_role_by_identifier(text,text) from public, anon;
grant execute on function public.tm_revoke_role_by_identifier(text,text) to authenticated;

-- Takes a creator off the page. The card stays hidden in the database, so it comes
-- back as it was if the rank is given again.
create or replace function public.tm_remove_creator(p_user uuid)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  if not exists (select 1 from public.user_roles r where r.user_id = p_user and r.role = 'trapcreator') then raise exception 'Nie znaleziono Trap Creatora.'; end if;
  perform public.tm_revoke_role(p_user, 'trapcreator');
end;
$$;
revoke all on function public.tm_remove_creator(uuid) from public, anon;
grant execute on function public.tm_remove_creator(uuid) to authenticated;

-- Accounts with their e-mails, from Admin up.
create or replace function public.tm_admin_accounts(p_search text default '')
returns table(user_id uuid, nickname text, email text, created_at timestamptz, roles text[])
language plpgsql stable security definer set search_path = ''
as $$
declare v text := lower(trim(coalesce(p_search, '')));
begin
  if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  return query
    select u.id, p.nickname::text, u.email::text, u.created_at, coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = u.id), '{}')
    from auth.users u left join public.profiles p on p.user_id = u.id
    where v = '' or position(v in lower(u.email)) > 0 or position(v in lower(p.nickname)) > 0
    order by u.created_at desc limit 50;
end;
$$;
revoke all on function public.tm_admin_accounts(text) from public, anon;
grant execute on function public.tm_admin_accounts(text) to authenticated;

-- Nicks ---------------------------------------------------------------------------------------
create or replace function public.tm_nick_problem(p_nick text, p_user uuid default null)
returns text language sql stable security definer set search_path = ''
as $$
  select case
    when nullif(trim(p_nick), '') is null then 'Wpisz nick. Bez niego nie można założyć konta.'
    when position('@' in p_nick) > 0 then 'Nick widzą wszyscy, więc nie wpisuj w nim adresu e-mail.'
    when trim(p_nick) !~ '^[[:alnum:]_][[:alnum:]_ .-]{1,30}[[:alnum:]_.-]$' then 'Nick musi mieć od 3 do 32 znaków: litery, cyfry, spacja, kropka, _ lub -.'
    when lower(trim(p_nick)) in ('gracz','admin','administrator','headadmin','owner','trapmasters','zapadek') then 'Ten nick jest zarezerwowany.'
    when exists (select 1 from public.profiles p where lower(trim(p.nickname)) = lower(trim(p_nick)) and p.user_id is distinct from p_user) then 'Ten nick jest już zajęty.'
    else '' end;
$$;
revoke all on function public.tm_nick_problem(text,uuid) from public, anon, authenticated;
-- Nicks are public, so a guest may ask whether one is free.
create or replace function public.tm_check_nick(p_nick text)
returns text language sql stable security definer set search_path = ''
as $$ select public.tm_nick_problem(left(p_nick, 100), auth.uid()); $$;
revoke all on function public.tm_check_nick(text) from public;
grant execute on function public.tm_check_nick(text) to anon, authenticated;

create or replace function public.tm_guard_nick()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare problem text;
begin
  if tg_op = 'UPDATE' and new.nickname is not distinct from old.nickname then return new; end if;
  new.nickname := trim(new.nickname);
  -- Two people cannot take one nick in the same moment.
  perform pg_advisory_xact_lock(hashtext('tm_nick:' || lower(coalesce(new.nickname, ''))));
  problem := public.tm_nick_problem(new.nickname, new.user_id);
  if problem <> '' then raise exception '%', problem; end if;
  return new;
end;
$$;
revoke all on function public.tm_guard_nick() from public, anon, authenticated;
drop trigger if exists tm_guard_nick on public.profiles;
create trigger tm_guard_nick before insert or update of nickname on public.profiles for each row execute function public.tm_guard_nick();

-- An account without a nick is not created at all. Before, it got the beginning of
-- the e-mail as its public nick.
create or replace function public.handle_new_user_profile()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.profiles(user_id, nickname)
  values (new.id, coalesce(new.raw_user_meta_data->>'nickname', new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'minecraft_nick', ''));
  return new;
end;
$$;
-- The second trigger did the same job once more.
create or replace function public.create_profile_for_new_user()
returns trigger language plpgsql security definer set search_path = ''
as $$ begin return new; end; $$;
revoke all on function public.handle_new_user_profile() from public, anon, authenticated;
revoke all on function public.create_profile_for_new_user() from public, anon, authenticated;

-- Four in a row ----------------------------------------------------------------------------------
drop function if exists public.tm_mines_play(integer);
alter table public.tm_games drop constraint if exists tm_games_game_check;
alter table public.tm_games add constraint tm_games_game_check check (game in ('mines','lamps','four'));
alter table public.tm_games add column if not exists points bigint not null default 0;

-- The board is 42 letters, from the top left corner: 7 columns, 6 rows.
create or replace function public.tm_four_drop(p_board text, p_col integer, p_side text)
returns text language sql immutable set search_path = ''
as $$
  select overlay(p_board placing p_side from max(r) * 7 + p_col + 1 for 1) from generate_series(0, 5) r where substr(p_board, r * 7 + p_col + 1, 1) = '-';
$$;
-- How many lines of four hold exactly p_need blocks of one side and nothing else.
create or replace function public.tm_four_lines(p_board text, p_side text, p_need integer)
returns integer language sql immutable set search_path = ''
as $$
  select count(*)::integer from generate_series(0, 41) c cross join (values (1), (7), (8), (6)) d(s)
  cross join lateral (select substr(p_board, c + 1, 1) || substr(p_board, c + s + 1, 1) || substr(p_board, c + 2 * s + 1, 1) || substr(p_board, c + 3 * s + 1, 1) as four) q
  where (s = 1 or c <= 20) and (s = 7 or case when s = 6 then c % 7 >= 3 else c % 7 <= 3 end)
    and char_length(replace(four, p_side, '')) = 4 - p_need and char_length(replace(four, '-', '')) = p_need;
$$;
revoke all on function public.tm_four_drop(text,integer,text) from public, anon, authenticated;
revoke all on function public.tm_four_lines(text,text,integer) from public, anon, authenticated;

create or replace function public.tm_four_play(p_col integer default null, p_level integer default 1)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); g public.tm_games; b text; t text; lvl integer; res text := ''; best numeric; score numeric; pick text; sloppy boolean;
begin
  if not public.has_trapmaster_access() then raise exception 'Zaloguj się.'; end if;
  insert into public.tm_games(user_id, game) values (me, 'four') on conflict do nothing;
  select * into g from public.tm_games where user_id = me and game = 'four' for update;
  if p_col is null then
    b := repeat('-', 42);
    update public.tm_games set state = jsonb_build_object('board', b, 'level', greatest(0, least(2, coalesce(p_level, 1)))), active = true, updated_at = now() where user_id = me and game = 'four';
    return jsonb_build_object('board', b, 'result', '');
  end if;
  if not g.active then raise exception 'Zacznij nową grę.'; end if;
  if p_col not between 0 and 6 then raise exception 'Zły ruch.'; end if;
  b := public.tm_four_drop(g.state->>'board', p_col, 'X');
  if b is null then return jsonb_build_object('board', g.state->>'board', 'result', ''); end if;
  lvl := (g.state->>'level')::integer;
  if public.tm_four_lines(b, 'X', 4) > 0 then res := 'win';
  else
    sloppy := random() < (array[0.45, 0.12, 0])[lvl + 1];
    for c in 0..6 loop
      t := public.tm_four_drop(b, c, 'O');
      continue when t is null;
      score := random();
      if not sloppy then
        score := score + 3 - abs(c - 3) + 5 * public.tm_four_lines(t, 'O', 3) + public.tm_four_lines(t, 'O', 2) - 4 * public.tm_four_lines(t, 'X', 3)
          + 100000 * least(1, public.tm_four_lines(t, 'O', 4)) + 10000 * least(1, public.tm_four_lines(public.tm_four_drop(b, c, 'X'), 'X', 4))
          -- Never open a winning place for the player.
          - 1000 * (select count(*) from generate_series(0, 6) n where public.tm_four_lines(public.tm_four_drop(t, n, 'X'), 'X', 4) > 0);
      end if;
      if best is null or score > best then best := score; pick := t; end if;
    end loop;
    b := coalesce(pick, b);
    if public.tm_four_lines(b, 'O', 4) > 0 then res := 'lose'; elsif position('-' in b) = 0 then res := 'draw'; end if;
  end if;
  update public.tm_games set state = jsonb_build_object('board', b, 'level', lvl), active = (res = ''), updated_at = now(),
    wins = wins + (res = 'win')::integer, games = games + (res <> '')::integer, points = points + case when res = 'win' then (array[1, 3, 6])[lvl + 1] else 0 end
  where user_id = me and game = 'four';
  return jsonb_build_object('board', b, 'result', res);
end;
$$;
revoke all on function public.tm_four_play(integer,integer) from public, anon;
grant execute on function public.tm_four_play(integer,integer) to authenticated;

-- Lamps: the start of a game now tells the record too.
create or replace function public.tm_lamps_play(p_answer text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); g public.tm_games; seq text; rounds integer;
begin
  if not public.has_trapmaster_access() then raise exception 'Zaloguj się.'; end if;
  insert into public.tm_games(user_id, game) values (me, 'lamps') on conflict do nothing;
  select * into g from public.tm_games where user_id = me and game = 'lamps' for update;
  if p_answer is null then
    seq := floor(random() * 4)::integer::text || floor(random() * 4)::integer::text || floor(random() * 4)::integer::text;
    update public.tm_games set state = jsonb_build_object('seq', seq), active = true, updated_at = now() where user_id = me and game = 'lamps';
    return jsonb_build_object('seq', seq, 'round', 0, 'result', '', 'best', g.best);
  end if;
  if not g.active then raise exception 'Zacznij nową grę.'; end if;
  seq := g.state->>'seq';
  rounds := char_length(seq) - 3;
  -- Nobody can watch and press that fast, so such an answer is not a real one.
  if p_answer <> seq or now() - g.updated_at < char_length(seq) * interval '0.25 seconds' or rounds >= 97 then
    update public.tm_games set active = false, games = games + 1, updated_at = now() where user_id = me and game = 'lamps';
    return jsonb_build_object('seq', '', 'round', rounds, 'result', 'lose', 'best', g.best);
  end if;
  seq := seq || floor(random() * 4)::integer::text;
  update public.tm_games set state = jsonb_build_object('seq', seq), best = greatest(best, rounds + 1), updated_at = now() where user_id = me and game = 'lamps';
  return jsonb_build_object('seq', seq, 'round', rounds + 1, 'result', '');
end;
$$;
revoke all on function public.tm_lamps_play(text) from public, anon;
grant execute on function public.tm_lamps_play(text) to authenticated;

create or replace function public.tm_game_rankings()
returns jsonb language sql stable security definer set search_path = ''
as $$
with people as (
  select p.user_id, public.tm_public_nick(p.nickname, p.minecraft_nick) as name, p.minecraft_nick::text as mc from public.profiles p
), boards(key, name, mc, value, n) as (
  select 'p_ttt', p.name, p.mc, g.points, g.wins from public.tm_ttt g join people p using (user_id) where g.points > 0
  union all select 'p_four', p.name, p.mc, g.points, g.wins from public.tm_games g join people p using (user_id) where g.game = 'four' and g.points > 0
  union all select 'p_lamps', p.name, p.mc, g.best, g.games from public.tm_games g join people p using (user_id) where g.game = 'lamps' and g.best > 0
), ranked as (
  select b.*, row_number() over (partition by key order by value desc, n, name) as place from boards b
)
select coalesce(jsonb_object_agg(key, list), '{}'::jsonb) from (
  select key, jsonb_agg(jsonb_build_object('name', name, 'mc', mc, 'value', value, 'n', n) order by place) as list
  from ranked where place <= 10 group by key
) q;
$$;
revoke all on function public.tm_game_rankings() from public;
grant execute on function public.tm_game_rankings() to anon, authenticated;

notify pgrst, 'reload schema';
