-- TrapMasters: biome/terrain/place filters, public ratings with nicks, rankings,
-- tic-tac-toe on the server, visit tracking and staff site statistics.
-- Apply to the Beta Supabase project first. Not run automatically.
begin;

-- Where a trap fits (empty list = fits everywhere) ----------------------------
alter table public.traps
  add column if not exists biomes text[] not null default '{}',
  add column if not exists terrains text[] not null default '{}',
  add column if not exists places text[] not null default '{}';

-- Ratings ---------------------------------------------------------------------
create table if not exists public.tm_creator_reviews (
  id uuid primary key default gen_random_uuid(),
  creator_user_id uuid not null references auth.users(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating between 1 and 10),
  body text not null default '' check (char_length(body) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (creator_user_id, user_id)
);
alter table public.tm_creator_reviews enable row level security;
revoke all on public.tm_creator_reviews from anon, authenticated;

-- All ratings are written through tm_save_review, which checks every rule.
revoke insert, update, delete on public.trap_reviews from anon, authenticated;
revoke insert, update, delete on public.tm_site_reviews from anon, authenticated;

create or replace function public.tm_save_review(p_kind text, p_target uuid, p_rating integer, p_body text)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); txt text := left(trim(coalesce(p_body,'')), 2000);
begin
  if me is null then raise exception 'Zaloguj się, aby ocenić.'; end if;
  if p_rating is null or p_rating not between 1 and 10 then raise exception 'Ocena musi być od 1 do 10.'; end if;
  if p_kind = 'site' then
    insert into public.tm_site_reviews(user_id, rating, body) values (me, p_rating, txt)
    on conflict (user_id) do update set rating = excluded.rating, body = excluded.body, updated_at = now();
  elsif p_kind = 'trap' then
    if not exists (select 1 from public.traps t where t.id = p_target and t.published) then raise exception 'Nie znaleziono trapa.'; end if;
    if exists (select 1 from public.traps t where t.id = p_target and coalesce(t.author_user_id, t.created_by) = me) then raise exception 'Nie możesz ocenić własnego trapa.'; end if;
    insert into public.trap_reviews(trap_id, user_id, rating, body) values (p_target, me, p_rating, txt)
    on conflict (trap_id, user_id) do update set rating = excluded.rating, body = excluded.body, updated_at = now();
  elsif p_kind = 'creator' then
    if p_target = me then raise exception 'Nie możesz ocenić samego siebie.'; end if;
    if not exists (select 1 from public.user_roles r where r.user_id = p_target and r.role = 'trapcreator') then raise exception 'Nie znaleziono Trap Creatora.'; end if;
    insert into public.tm_creator_reviews(creator_user_id, user_id, rating, body) values (p_target, me, p_rating, txt)
    on conflict (creator_user_id, user_id) do update set rating = excluded.rating, body = excluded.body, updated_at = now();
  else raise exception 'Nieprawidłowy rodzaj oceny.';
  end if;
end;
$$;
revoke all on function public.tm_save_review(text,uuid,integer,text) from public, anon;
grant execute on function public.tm_save_review(text,uuid,integer,text) to authenticated;

-- Authors remove their own rating; staff can remove abusive ones.
create or replace function public.tm_delete_review(p_kind text, p_id uuid)
returns void language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); staff boolean;
begin
  if me is null then raise exception 'Zaloguj się.'; end if;
  staff := public.tm_has_role(array['admin','headadmin','owner']);
  if p_kind = 'site' then delete from public.tm_site_reviews where id = p_id and (user_id = me or staff);
  elsif p_kind = 'trap' then delete from public.trap_reviews where id = p_id and (user_id = me or staff);
  elsif p_kind = 'creator' then delete from public.tm_creator_reviews where id = p_id and (user_id = me or staff);
  else raise exception 'Nieprawidłowy rodzaj oceny.';
  end if;
end;
$$;
revoke all on function public.tm_delete_review(text,uuid) from public, anon;
grant execute on function public.tm_delete_review(text,uuid) to authenticated;

-- Everybody sees who wrote a review (nick only, never the e-mail).
create or replace function public.tm_reviews(p_kind text, p_target uuid default null)
returns table(id uuid, nick text, mc text, rating integer, body text, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = ''
as $$
  select r.id, coalesce(nullif(trim(p.nickname), ''), 'Gracz')::text, p.minecraft_nick::text, r.rating, r.body, r.created_at,
         coalesce(r.user_id = auth.uid(), false)
  from (
    select s.id, s.user_id, s.rating, s.body, s.created_at from public.tm_site_reviews s where p_kind = 'site'
    union all
    select t.id, t.user_id, t.rating, t.body, t.created_at from public.trap_reviews t
      join public.traps x on x.id = t.trap_id and x.published where p_kind = 'trap' and t.trap_id = p_target
    union all
    select c.id, c.user_id, c.rating, c.body, c.created_at from public.tm_creator_reviews c where p_kind = 'creator' and c.creator_user_id = p_target
    union all
    select o.id, o.user_id, null::integer, o.body, o.created_at from public.tm_opinions o where p_kind = 'opinion'
  ) r
  left join public.profiles p on p.user_id = r.user_id
  order by r.created_at desc
  limit 200;
$$;
revoke all on function public.tm_reviews(text,uuid) from public;
grant execute on function public.tm_reviews(text,uuid) to anon, authenticated;

create or replace function public.tm_score_summary()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'site', (select jsonb_build_object('avg', coalesce(round(avg(rating), 1), 0), 'n', count(*)) from public.tm_site_reviews),
    'creators', coalesce((select jsonb_object_agg(q.creator_user_id, jsonb_build_object('avg', q.a, 'n', q.n)) from (
      select creator_user_id, round(avg(rating), 1) as a, count(*) as n from public.tm_creator_reviews group by creator_user_id) q), '{}'::jsonb),
    'traps', coalesce((select jsonb_object_agg(t.id, jsonb_build_object('avg', coalesce(r.a, 0), 'n', coalesce(r.n, 0), 'downloads', coalesce(d.n, 0)))
      from public.traps t
      left join (select trap_id, round(avg(rating), 1) as a, count(*) as n from public.trap_reviews group by trap_id) r on r.trap_id = t.id
      left join (select trap_id, count(distinct (user_id, downloaded_at::date)) as n from public.tm_download_events group by trap_id) d on d.trap_id = t.id
      where t.published and t.collection <> 'backup'), '{}'::jsonb)
  );
$$;
revoke all on function public.tm_score_summary() from public;
grant execute on function public.tm_score_summary() to anon, authenticated;

-- Counters --------------------------------------------------------------------
create table if not exists public.tm_bot_messages (
  user_id uuid primary key references auth.users(id) on delete cascade,
  total bigint not null default 0,
  last_at timestamptz not null default now()
);
create table if not exists public.tm_trap_searches (
  trap_id uuid not null references public.traps(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  day date not null default current_date,
  primary key (trap_id, user_id, day)
);
create table if not exists public.tm_ttt (
  user_id uuid primary key references auth.users(id) on delete cascade,
  board text not null default '---------' check (board ~ '^[-XO]{9}$'),
  active boolean not null default false,
  started_at timestamptz not null default now(),
  wins bigint not null default 0,
  losses bigint not null default 0,
  draws bigint not null default 0
);
alter table public.tm_bot_messages enable row level security;
alter table public.tm_trap_searches enable row level security;
alter table public.tm_ttt enable row level security;
revoke all on public.tm_bot_messages, public.tm_trap_searches, public.tm_ttt from anon, authenticated;

-- Only the number of messages is kept, never their text.
create or replace function public.tm_log_bot_message()
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.tm_bot_messages as m (user_id, total) values (auth.uid(), 1)
  on conflict (user_id) do update set total = m.total + 1, last_at = now()
  where m.last_at < now() - interval '2 seconds';
end;
$$;
revoke all on function public.tm_log_bot_message() from public, anon;
grant execute on function public.tm_log_bot_message() to authenticated;

-- One account counts once per trap per day.
create or replace function public.tm_log_trap_search(p_traps uuid[])
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.tm_trap_searches(trap_id, user_id)
  select t.id, auth.uid() from public.traps t where t.published and t.id = any(p_traps[1:5])
  on conflict do nothing;
end;
$$;
revoke all on function public.tm_log_trap_search(uuid[]) from public, anon;
grant execute on function public.tm_log_trap_search(uuid[]) to authenticated;

create or replace function public.tm_ttt_winner(b text)
returns text language sql immutable set search_path = ''
as $$
  select substr(b, l[1], 1) from (values (array[1,2,3]),(array[4,5,6]),(array[7,8,9]),(array[1,4,7]),(array[2,5,8]),(array[3,6,9]),(array[1,5,9]),(array[3,5,7])) as v(l)
  where substr(b, l[1], 1) <> '-' and substr(b, l[1], 1) = substr(b, l[2], 1) and substr(b, l[1], 1) = substr(b, l[3], 1)
  limit 1;
$$;
revoke all on function public.tm_ttt_winner(text) from public, anon, authenticated;

-- The whole game runs here, so a win cannot be sent in from the browser.
-- p_cell null starts a new game, 1-9 is the player's move.
create or replace function public.tm_ttt_play(p_cell integer default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); g public.tm_ttt; b text; pick integer; i integer; res text := ''; side text;
begin
  if me is null then raise exception 'Zaloguj się.'; end if;
  insert into public.tm_ttt(user_id) values (me) on conflict do nothing;
  select * into g from public.tm_ttt where user_id = me for update;
  if p_cell is null then
    update public.tm_ttt set board = '---------', active = true, started_at = now() where user_id = me;
    return jsonb_build_object('board', '---------', 'result', '');
  end if;
  if not g.active then raise exception 'Zacznij nową grę.'; end if;
  if p_cell not between 1 and 9 or substr(g.board, p_cell, 1) <> '-' then
    return jsonb_build_object('board', g.board, 'result', '');
  end if;
  b := overlay(g.board placing 'X' from p_cell for 1);
  if public.tm_ttt_winner(b) = 'X' then res := 'win';
  elsif position('-' in b) = 0 then res := 'draw';
  else
    -- The bot takes a win, then blocks, but overlooks things now and then.
    if random() > 0.2 then
      foreach side in array array['O','X'] loop
        for i in 1..9 loop
          if pick is null and substr(b, i, 1) = '-' and public.tm_ttt_winner(overlay(b placing side from i for 1)) = side then pick := i; end if;
        end loop;
      end loop;
      if pick is null and substr(b, 5, 1) = '-' then pick := 5; end if;
    end if;
    if pick is null then
      select n into pick from generate_series(1, 9) n where substr(b, n, 1) = '-' order by random() limit 1;
    end if;
    b := overlay(b placing 'O' from pick for 1);
    if public.tm_ttt_winner(b) = 'O' then res := 'lose';
    elsif position('-' in b) = 0 then res := 'draw';
    end if;
  end if;
  update public.tm_ttt set board = b, active = (res = ''),
    wins = wins + (res = 'win')::integer, losses = losses + (res = 'lose')::integer, draws = draws + (res = 'draw')::integer
  where user_id = me;
  return jsonb_build_object('board', b, 'result', res);
end;
$$;
revoke all on function public.tm_ttt_play(integer) from public, anon;
grant execute on function public.tm_ttt_play(integer) to authenticated;

-- Visits ----------------------------------------------------------------------
create index if not exists tm_page_views_session_idx on public.tm_page_views(session_key, viewed_at desc);
create index if not exists tm_page_views_time_idx on public.tm_page_views(viewed_at);
revoke insert on public.tm_page_views from anon, authenticated;

create or replace function public.tm_track_view(p_session text, p_path text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if p_session is null or p_session !~ '^[0-9a-f-]{36}$' or p_path is null or p_path !~ '^/[A-Za-z0-9/_-]{0,120}$' then return; end if;
  if exists (select 1 from public.tm_page_views v where v.session_key = p_session and v.viewed_at > now() - interval '1 second') then return; end if;
  insert into public.tm_page_views(user_id, session_key, page_path) values (auth.uid(), p_session, p_path);
end;
$$;
revoke all on function public.tm_track_view(text,text) from public;
grant execute on function public.tm_track_view(text,text) to anon, authenticated;

-- Rankings --------------------------------------------------------------------
create or replace function public.tm_rankings()
returns jsonb language sql stable security definer set search_path = ''
as $$
with people as (
  select p.user_id, trim(p.nickname)::text as name, p.minecraft_nick::text as mc from public.profiles p where nullif(trim(p.nickname), '') is not null
), dl as (
  select distinct d.user_id, d.trap_id, d.downloaded_at::date as day from public.tm_download_events d
), t as (
  select x.id, x.title::text as name, x.author_name::text as mc, x.author_user_id from public.traps x where x.published and x.collection <> 'backup'
), tr as (
  select r.trap_id, avg(r.rating) as a, count(*) as n from public.trap_reviews r group by r.trap_id
), c as (
  select distinct p.user_id, p.name, coalesce(cp.minecraft_username, p.mc) as mc
  from people p join public.user_roles r on r.user_id = p.user_id and r.role = 'trapcreator'
  left join public.creator_profiles cp on cp.user_id = p.user_id
), boards(key, name, mc, value, n, sort) as (
  select 'p_downloads', p.name, p.mc, count(*)::numeric, null::bigint, count(*)::numeric from dl join people p using (user_id) group by p.user_id, p.name, p.mc
  union all select 'p_time', p.name, p.mc, sum(a.seconds)::numeric, null, sum(a.seconds)::numeric from public.tm_active_time a join people p using (user_id) group by p.user_id, p.name, p.mc
  union all select 'p_bot', p.name, p.mc, b.total, null, b.total from public.tm_bot_messages b join people p using (user_id)
  union all select 'p_ttt', p.name, p.mc, g.wins, g.wins + g.losses + g.draws, g.wins from public.tm_ttt g join people p using (user_id) where g.wins > 0
  union all select 't_rated', t.name, t.mc, tr.n, null, tr.n from t join tr on tr.trap_id = t.id
  union all select 't_downloads', t.name, t.mc, count(*), null, count(*) from t join dl on dl.trap_id = t.id group by t.id, t.name, t.mc
  union all select 't_searched', t.name, t.mc, count(*), null, count(*) from t join public.tm_trap_searches s on s.trap_id = t.id group by t.id, t.name, t.mc
  -- A few missing votes are counted as average, so one 10/10 does not win outright.
  union all select 't_best', t.name, t.mc, round(tr.a, 1), tr.n, (tr.a * tr.n + 5.5 * 3) / (tr.n + 3) from t join tr on tr.trap_id = t.id
  union all select 'c_traps', c.name, c.mc, count(*), null, count(*) from c join t on t.author_user_id = c.user_id group by c.user_id, c.name, c.mc
  union all select 'c_downloads', c.name, c.mc, count(*), null, count(*) from c join t on t.author_user_id = c.user_id join dl on dl.trap_id = t.id group by c.user_id, c.name, c.mc
  union all select 'c_best', c.name, c.mc, round(avg(r.rating), 1), count(*), (sum(r.rating) + 5.5 * 3) / (count(*) + 3) from c join public.tm_creator_reviews r on r.creator_user_id = c.user_id group by c.user_id, c.name, c.mc
  union all select 'c_trap_best', c.name, c.mc, round(sum(tr.a * tr.n) / sum(tr.n), 1), sum(tr.n)::bigint, (sum(tr.a * tr.n) + 5.5 * 3) / (sum(tr.n) + 3) from c join t on t.author_user_id = c.user_id join tr on tr.trap_id = t.id group by c.user_id, c.name, c.mc
), ranked as (
  select b.*, row_number() over (partition by key order by sort desc, name) as place from boards b
)
select coalesce(jsonb_object_agg(key, list), '{}'::jsonb) from (
  select key, jsonb_agg(jsonb_build_object('name', name, 'mc', mc, 'value', value, 'n', n) order by place) as list
  from ranked where place <= 10 group by key
) q;
$$;
revoke all on function public.tm_rankings() from public;
grant execute on function public.tm_rankings() to anon, authenticated;

-- "Statystyki strony" in the staff panel --------------------------------------
create or replace function public.tm_admin_site_stats()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  return jsonb_build_object(
    'accounts', (select count(*) from auth.users),
    'new_accounts_7d', (select count(*) from auth.users where created_at > now() - interval '7 days'),
    'traps', (select count(*) from public.traps where published),
    'downloads', (select count(*) from public.tm_download_events),
    'downloads_7d', (select count(*) from public.tm_download_events where downloaded_at > now() - interval '7 days'),
    'visits', (select count(distinct session_key) from public.tm_page_views),
    'visits_today', (select count(distinct session_key) from public.tm_page_views where viewed_at >= date_trunc('day', now())),
    'visits_7d', (select count(distinct session_key) from public.tm_page_views where viewed_at > now() - interval '7 days'),
    'page_views', (select count(*) from public.tm_page_views),
    'active_hours', (select coalesce(round(sum(seconds) / 3600.0, 1), 0) from public.tm_active_time),
    'reviews', (select count(*) from public.tm_site_reviews) + (select count(*) from public.trap_reviews) + (select count(*) from public.tm_creator_reviews),
    'bot_messages', (select coalesce(sum(total), 0) from public.tm_bot_messages),
    'ttt_games', (select coalesce(sum(wins + losses + draws), 0) from public.tm_ttt),
    'pages', coalesce((select jsonb_object_agg(q.page_path, q.n) from (select page_path, count(*) as n from public.tm_page_views group by page_path order by n desc limit 60) q), '{}'::jsonb),
    'days', (select jsonb_agg(jsonb_build_object('day', d::date, 'visits', (select count(distinct v.session_key) from public.tm_page_views v where v.viewed_at >= d and v.viewed_at < d + interval '1 day')) order by d)
             from generate_series(date_trunc('day', now()) - interval '13 days', date_trunc('day', now()), interval '1 day') d)
  );
end;
$$;
revoke all on function public.tm_admin_site_stats() from public, anon;
grant execute on function public.tm_admin_site_stats() to authenticated;

commit;
