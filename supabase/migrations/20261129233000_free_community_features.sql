-- TrapMasters Beta: free access, public download counting, community site ratings and free leaderboards.
create table if not exists public.tm_site_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  rating integer not null check (rating between 1 and 10),
  body text not null default '' check (char_length(body) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id)
);
alter table public.tm_site_reviews enable row level security;
drop policy if exists "Site reviews are public" on public.tm_site_reviews;
drop policy if exists "Users create own site review" on public.tm_site_reviews;
drop policy if exists "Users update own site review" on public.tm_site_reviews;
drop policy if exists "Users delete own site review" on public.tm_site_reviews;
create policy "Site reviews are public" on public.tm_site_reviews for select using (true);
create policy "Users create own site review" on public.tm_site_reviews for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users update own site review" on public.tm_site_reviews for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete own site review" on public.tm_site_reviews for delete to authenticated using (user_id = (select auth.uid()));
grant select on public.tm_site_reviews to anon, authenticated;
grant insert, update, delete on public.tm_site_reviews to authenticated;

drop policy if exists "Authors edit opinions while subscribed" on public.tm_opinions;
drop policy if exists "Subscribers create opinions" on public.tm_opinions;
create policy "Users create own opinions" on public.tm_opinions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users edit own opinions" on public.tm_opinions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "Users manage own reviews with access" on public.trap_reviews;
create policy "Users manage own trap reviews" on public.trap_reviews for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create or replace function public.has_trapmaster_access()
returns boolean language sql stable security definer set search_path = ''
as $function$ select auth.uid() is not null $function$;

alter table public.tm_download_events alter column user_id drop not null;
create or replace function public.tm_record_trap_download(p_trap_id uuid)
returns void language plpgsql security definer set search_path = ''
as $function$
declare v_user_id uuid := auth.uid();
begin
  if not exists (
    select 1 from public.traps t
    where t.id = p_trap_id and t.published = true
      and (t.collection <> 'backup' or public.tm_has_role(array['admin','headadmin','owner']))
  ) then
    raise exception 'Nie znaleziono dostępnego schematu.';
  end if;
  insert into public.tm_download_events(user_id, trap_id) values (v_user_id, p_trap_id);
  if v_user_id is not null then
    insert into public.trap_views(user_id, trap_id) values (v_user_id, p_trap_id);
  end if;
end;
$function$;
grant execute on function public.tm_record_trap_download(uuid) to anon, authenticated;

create or replace function public.tm_public_leaderboards()
returns jsonb language sql stable security definer set search_path = ''
as $function$
with distinct_days as (
  select distinct user_id, viewed_at::date as active_day
  from public.tm_page_views where user_id is not null
), islands as (
  select user_id, active_day,
    active_day - (row_number() over (partition by user_id order by active_day))::integer as grp
  from distinct_days
), streaks as (
  select user_id, max(day_count)::integer as days
  from (select user_id, grp, count(*)::integer as day_count from islands group by user_id, grp) x
  group by user_id
)
select jsonb_build_object(
  'most_downloaded', coalesce((select jsonb_agg(to_jsonb(x)) from (
    select p.nickname as account_name, count(*)::bigint as downloads
    from public.tm_download_events d join public.profiles p on p.user_id=d.user_id
    where p.nickname is not null
    group by p.nickname order by downloads desc, p.nickname limit 10
  ) x), '[]'::jsonb),
  'longest_streak', coalesce((select jsonb_agg(to_jsonb(x)) from (
    select p.nickname as account_name, max(s.days)::integer as days
    from streaks s join public.profiles p on p.user_id=s.user_id
    where p.nickname is not null
    group by p.nickname order by days desc, p.nickname limit 10
  ) x), '[]'::jsonb),
  'most_active', coalesce((select jsonb_agg(to_jsonb(x)) from (
    select p.nickname as account_name, sum(a.seconds)::bigint as seconds
    from public.tm_active_time a join public.profiles p on p.user_id=a.user_id
    where p.nickname is not null
    group by p.nickname order by seconds desc, p.nickname limit 10
  ) x), '[]'::jsonb)
);
$function$;
