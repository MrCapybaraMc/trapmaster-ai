create or replace function public.tm_set_support_ticket_status(p_ticket_id uuid,p_status text)
returns void language plpgsql security definer set search_path = ''
as $function$
begin
 if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
 if p_status not in ('open','in_progress','answered','closed') then raise exception 'Nieprawidłowy status ticketa.'; end if;
 update public.support_tickets set status=p_status where id=p_ticket_id;
 if not found then raise exception 'Nie znaleziono ticketa.'; end if;
end;
$function$;
revoke execute on function public.tm_set_support_ticket_status(uuid,text) from public,anon;
grant execute on function public.tm_set_support_ticket_status(uuid,text) to authenticated;
