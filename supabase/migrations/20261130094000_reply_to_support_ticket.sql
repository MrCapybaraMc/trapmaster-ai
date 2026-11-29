alter table public.tm_admin_replies add column if not exists support_ticket_id uuid references public.support_tickets(id) on delete set null;
create or replace function public.tm_reply_to_support_ticket(p_ticket_id uuid,p_subject text,p_body text)
returns uuid language plpgsql security definer set search_path = ''
as $function$
declare v_user_id uuid; v_reply_id uuid;
begin
 if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
 if char_length(trim(coalesce(p_subject,'')))<2 or char_length(trim(coalesce(p_body,'')))<2 then
  raise exception 'Temat i treść odpowiedzi są wymagane.';
 end if;
 select user_id into v_user_id from public.support_tickets where id=p_ticket_id for update;
 if v_user_id is null then raise exception 'Nie znaleziono ticketa.'; end if;
 insert into public.tm_admin_replies(recipient_user_id,staff_user_id,subject,body,support_ticket_id)
 values(v_user_id,auth.uid(),left(trim(p_subject),150),left(trim(p_body),4000),p_ticket_id)
 returning id into v_reply_id;
 update public.support_tickets set status='answered' where id=p_ticket_id;
 return v_reply_id;
end;
$function$;
revoke execute on function public.tm_reply_to_support_ticket(uuid,text,text) from public,anon;
grant execute on function public.tm_reply_to_support_ticket(uuid,text,text) to authenticated;
