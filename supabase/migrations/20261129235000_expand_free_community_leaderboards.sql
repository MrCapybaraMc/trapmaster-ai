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
  ) x), '[]'::jsonb),
  'top_rated_traps', coalesce((select jsonb_agg(to_jsonb(x)) from (
    select t.title as account_name, round(avg(r.rating)::numeric,1) as rating, count(*)::integer as reviews
    from public.trap_reviews r join public.traps t on t.id=r.trap_id
    where t.published=true
    group by t.id,t.title
    having count(*) >= 1
    order by avg(r.rating) desc, count(*) desc, t.title limit 10
  ) x), '[]'::jsonb),
  'top_creators', coalesce((select jsonb_agg(to_jsonb(x)) from (
    select p.nickname as account_name, count(t.id)::integer as traps
    from public.traps t join public.profiles p on p.user_id=t.created_by
    where t.published=true and p.nickname is not null
    group by p.nickname order by traps desc,p.nickname limit 10
  ) x), '[]'::jsonb)
);
$function$;
