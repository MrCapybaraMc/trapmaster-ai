-- Some accounts have their e-mail address saved as the nick. Nothing public may
-- show it: the Minecraft nick is used instead, or just "Gracz".
create or replace function public.tm_public_nick(p_nick text, p_mc text)
returns text language sql immutable set search_path = ''
as $$
  select case
    when nullif(trim(p_nick), '') is not null and position('@' in p_nick) = 0 then trim(p_nick)
    when nullif(trim(p_mc), '') is not null and position('@' in p_mc) = 0 then trim(p_mc)
    else 'Gracz' end;
$$;
revoke all on function public.tm_public_nick(text,text) from public, anon, authenticated;

create or replace function public.tm_reviews(p_kind text, p_target uuid default null)
returns table(id uuid, nick text, mc text, rating integer, body text, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = ''
as $$
  select r.id, public.tm_public_nick(p.nickname, p.minecraft_nick), p.minecraft_nick::text, r.rating, r.body, r.created_at,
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

create or replace function public.tm_rankings()
returns jsonb language sql stable security definer set search_path = ''
as $$
with people as (
  select p.user_id, public.tm_public_nick(p.nickname, p.minecraft_nick) as name, p.minecraft_nick::text as mc from public.profiles p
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

create or replace function public.tm_creator_directory()
returns table(id uuid,user_id uuid,account_nick text,minecraft_username text,bio text,socials jsonb,avatar_url text,created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.user_id, public.tm_public_nick(p.nickname, coalesce(c.minecraft_username, p.minecraft_nick)), c.minecraft_username, c.bio, c.socials,
         coalesce(c.avatar_url, p.avatar_url), c.created_at
  from public.creator_profiles c
  left join public.profiles p on p.user_id = c.user_id
  where exists (select 1 from public.user_roles r where r.user_id = c.user_id and r.role = 'trapcreator')
  order by c.created_at;
$$;
revoke all on function public.tm_creator_directory() from public;
grant execute on function public.tm_creator_directory() to anon, authenticated;

create or replace function public.tm_creator_chat_history(p_limit integer default 100)
returns table(id bigint,user_id uuid,account_nick text,body text,created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.tm_has_role(array['trapcreator','owner']) then raise exception 'Czat jest dostępny tylko dla TrapCreatorów.'; end if;
  return query
    select * from (
      select m.id, m.user_id, public.tm_public_nick(p.nickname, p.minecraft_nick), m.body, m.created_at
      from public.creator_chat_messages m
      left join public.profiles p on p.user_id = m.user_id
      order by m.id desc
      limit greatest(1, least(coalesce(p_limit,100), 200))
    ) newest
    order by 1;
end;
$$;
revoke all on function public.tm_creator_chat_history(integer) from public, anon;
grant execute on function public.tm_creator_chat_history(integer) to authenticated;

-- Forum posts keep a copy of the author's name.
create or replace function public.tm_forum_hide_email()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if position('@' in coalesce(new.author_name, '')) > 0 then new.author_name := 'Gracz'; end if;
  return new;
end;
$$;
drop trigger if exists zz_tm_forum_hide_email on public.forum_posts;
create trigger zz_tm_forum_hide_email before insert or update on public.forum_posts for each row execute function public.tm_forum_hide_email();
update public.forum_posts set author_name = 'Gracz' where position('@' in author_name) > 0;

notify pgrst, 'reload schema';
