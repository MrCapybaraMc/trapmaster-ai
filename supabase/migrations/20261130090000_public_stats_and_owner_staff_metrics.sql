-- Public aggregate statistics and Owner-only per-staff work metrics.
create or replace function public.tm_public_stats()
returns jsonb language sql stable security definer set search_path = ''
as $function$
 select jsonb_build_object(
  'total_accounts',(select count(*) from auth.users),
  'site_started_at',(select min(created_at) from auth.users),
  'site_visits',(select count(distinct session_key) from public.tm_page_views),
  'page_views',(select count(*) from public.tm_page_views),
  'total_downloads',(select count(*) from public.tm_download_events),
  'active_users_30d',(select count(distinct user_id) from public.tm_page_views where user_id is not null and viewed_at>now()-interval '30 days'),
  'admins',(select count(distinct user_id) from public.user_roles where role in ('admin','headadmin','owner')),
  'headadmins',(select count(distinct user_id) from public.user_roles where role='headadmin'),
  'trapcreators',(select count(distinct user_id) from public.user_roles where role='trapcreator'),
  'traps',(select count(*) from public.traps where published=true)
 );
$function$;

create table if not exists public.tm_staff_work_log (
 id bigint generated always as identity primary key,
 staff_user_id uuid not null references auth.users(id) on delete cascade,
 action text not null check (action in ('ticket_answered','help_resolved')),
 source_id uuid not null,
 created_at timestamptz not null default now(),
 unique(action,source_id)
);
alter table public.tm_staff_work_log enable row level security;
revoke all on public.tm_staff_work_log from anon, authenticated;
grant select,insert on public.tm_staff_work_log to postgres;

create or replace function public.tm_log_admin_ticket_status()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
 if new.status is distinct from old.status
   and lower(new.status) in ('answered','resolved','closed','completed','done')
   and auth.uid() is not null
   and public.tm_has_role(array['admin','headadmin','owner']) then
   insert into public.tm_staff_work_log(staff_user_id,action,source_id)
   values(auth.uid(),'ticket_answered',new.id)
   on conflict(action,source_id) do nothing;
 end if;
 return new;
end;
$function$;
drop trigger if exists tm_log_support_ticket_status on public.support_tickets;
create trigger tm_log_support_ticket_status after update of status on public.support_tickets
for each row execute function public.tm_log_admin_ticket_status();

create or replace function public.tm_log_admin_help_status()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
 if new.status is distinct from old.status
   and lower(new.status) in ('resolved','closed','completed','done','fixed')
   and auth.uid() is not null
   and public.tm_has_role(array['admin','headadmin','owner']) then
   insert into public.tm_staff_work_log(staff_user_id,action,source_id)
   values(auth.uid(),'help_resolved',new.id)
   on conflict(action,source_id) do nothing;
 end if;
 return new;
end;
$function$;
drop trigger if exists tm_log_bug_report_status on public.trap_bug_reports;
create trigger tm_log_bug_report_status after update of status on public.trap_bug_reports
for each row execute function public.tm_log_admin_help_status();

create or replace function public.tm_staff_activity_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $function$
declare result jsonb;
begin
 if not public.tm_has_role(array['owner']) then raise exception 'Dostęp tylko dla Ownera.'; end if;
 select coalesce(jsonb_agg(to_jsonb(x)),'[]'::jsonb) into result
 from (
  select u.id as user_id,u.email::text as email,
   string_agg(distinct r.role,', ' order by r.role) as roles,
   coalesce((select sum(a.seconds) from public.tm_active_time a where a.user_id=r.user_id),0)::bigint as active_seconds,
   coalesce((select count(*) from public.tm_page_views v where v.user_id=r.user_id),0)::bigint as page_views,
   coalesce((select count(*) from public.tm_admin_replies ar where ar.staff_user_id=r.user_id),0)::bigint as replies_sent,
   coalesce((select count(*) from public.tm_staff_work_log wl where wl.staff_user_id=r.user_id and wl.action='ticket_answered'),0)::bigint as tickets_answered,
   coalesce((select count(*) from public.tm_staff_work_log wl where wl.staff_user_id=r.user_id and wl.action='help_resolved'),0)::bigint as help_resolved,
   max(r.granted_at) as role_granted_at
  from public.user_roles r join auth.users u on u.id=r.user_id
  where r.role in ('admin','headadmin')
  group by r.user_id,u.id,u.email
  order by active_seconds desc
 ) x;
 return result;
end;
$function$;
revoke execute on function public.tm_staff_activity_overview() from public,anon,authenticated;
grant execute on function public.tm_staff_activity_overview() to authenticated;
