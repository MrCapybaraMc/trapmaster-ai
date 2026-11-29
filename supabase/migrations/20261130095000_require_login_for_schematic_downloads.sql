create or replace function public.tm_log_admin_ticket_status()
returns trigger language plpgsql security definer set search_path = ''
as $function$
begin
 if new.status is distinct from old.status
   and lower(new.status) = 'answered'
   and auth.uid() is not null
   and public.tm_has_role(array['admin','headadmin','owner']) then
   insert into public.tm_staff_work_log(staff_user_id,action,source_id)
   values(auth.uid(),'ticket_answered',new.id)
   on conflict(action,source_id) do nothing;
 end if;
 return new;
end;
$function$;

create or replace function public.tm_record_trap_download(p_trap_id uuid)
returns void language plpgsql security definer set search_path = ''
as $function$
declare v_user_id uuid := auth.uid();
begin
 if v_user_id is null then raise exception 'Zaloguj się, aby pobierać schematy.'; end if;
 if not exists (
   select 1 from public.traps t
   where t.id=p_trap_id and t.published=true
     and (t.collection <> 'backup' or public.tm_has_role(array['admin','headadmin','owner']))
 ) then
   raise exception 'Nie znaleziono dostępnego schematu.';
 end if;
 insert into public.tm_download_events(user_id,trap_id) values(v_user_id,p_trap_id);
 insert into public.trap_views(user_id,trap_id) values(v_user_id,p_trap_id);
end;
$function$;
revoke execute on function public.tm_record_trap_download(uuid) from anon,public;
grant execute on function public.tm_record_trap_download(uuid) to authenticated;
