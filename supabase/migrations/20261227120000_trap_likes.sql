-- Likes on traps. Everybody sees the number, only the owner of a like sees the like.
begin;
create table if not exists public.trap_likes (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  trap_id uuid not null references public.traps(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, trap_id)
);
create index if not exists trap_likes_trap on public.trap_likes (trap_id);
alter table public.trap_likes enable row level security;
revoke all on public.trap_likes from anon, authenticated;
grant select, delete on public.trap_likes to authenticated;
grant insert (trap_id) on public.trap_likes to authenticated;
drop policy if exists "Own likes readable" on public.trap_likes;
drop policy if exists "Like a visible trap" on public.trap_likes;
drop policy if exists "Take a like back" on public.trap_likes;
create policy "Own likes readable" on public.trap_likes for select to authenticated using (user_id = (select auth.uid()));
-- The subquery obeys the rules of the traps table, so hidden traps cannot be liked.
create policy "Like a visible trap" on public.trap_likes for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.has_trapmaster_access()) and exists (select 1 from public.traps t where t.id = trap_id and t.published));
create policy "Take a like back" on public.trap_likes for delete to authenticated using (user_id = (select auth.uid()));

create or replace function public.tm_score_summary() returns jsonb
language sql stable security definer set search_path to '' as $function$
  select jsonb_build_object(
    'site', (select jsonb_build_object('avg', coalesce(round(avg(rating), 1), 0), 'n', count(*)) from public.tm_site_reviews),
    'creators', coalesce((select jsonb_object_agg(q.creator_user_id, jsonb_build_object('avg', q.a, 'n', q.n)) from (
      select creator_user_id, round(avg(rating), 1) as a, count(*) as n from public.tm_creator_reviews group by creator_user_id) q), '{}'::jsonb),
    'traps', coalesce((select jsonb_object_agg(t.id, jsonb_build_object('avg', coalesce(r.a, 0), 'n', coalesce(r.n, 0), 'downloads', coalesce(d.n, 0), 'likes', coalesce(l.n, 0)))
      from public.traps t
      left join (select trap_id, round(avg(rating), 1) as a, count(*) as n from public.trap_reviews group by trap_id) r on r.trap_id = t.id
      left join (select trap_id, count(distinct (user_id, downloaded_at::date)) as n from public.tm_download_events group by trap_id) d on d.trap_id = t.id
      left join (select trap_id, count(*) as n from public.trap_likes group by trap_id) l on l.trap_id = t.id
      where t.published and t.collection <> 'backup'), '{}'::jsonb)
  );
$function$;
commit;
