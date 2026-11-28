create or replace function public.redeem_points_shop(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_cost bigint;
  v_hours integer;
  v_title text;
  v_balance bigint;
  v_start timestamptz;
  v_expiry timestamptz;
begin
  if v_user_id is null then raise exception 'Zaloguj się, aby skorzystać ze sklepu.'; end if;

  case p_item_id
    when 'access_24h' then v_cost := 2150; v_hours := 24; v_title := 'Dostęp TrapMaster 24h';
    when 'access_7d' then v_cost := 12000; v_hours := 168; v_title := 'Dostęp TrapMaster 7 dni';
    when 'access_30d' then v_cost := 40000; v_hours := 720; v_title := 'Dostęp TrapMaster 30 dni';
    else raise exception 'Nieznany produkt sklepu.';
  end case;

  insert into public.daily_points(user_id,balance)
  values(v_user_id,0)
  on conflict(user_id) do nothing;

  select balance into v_balance
  from public.daily_points
  where user_id = v_user_id
  for update;

  if v_balance < v_cost then
    raise exception 'Masz za mało Daily Points na ten produkt.';
  end if;

  select greatest(now(), coalesce(max(expires_at), now()))
  into v_start
  from public.daily_access_grants
  where user_id = v_user_id and expires_at > now();

  v_expiry := v_start + make_interval(hours => v_hours);

  update public.daily_points
  set balance = balance - v_cost, updated_at = now()
  where user_id = v_user_id;

  insert into public.daily_access_grants(user_id, points_spent, expires_at)
  values (v_user_id, v_cost::integer, v_expiry);

  return jsonb_build_object(
    'success', true,
    'item_id', p_item_id,
    'title', v_title,
    'points_spent', v_cost,
    'points_balance', v_balance - v_cost,
    'expires_at', v_expiry
  );
end;
$function$;

revoke all on function public.redeem_points_shop(text) from public, anon;
grant execute on function public.redeem_points_shop(text) to authenticated;

create or replace function public.tm_record_trap_download(p_trap_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_daily_limit integer := 0;
  v_downloads_today integer := 0;
  v_package_limit integer := 0;
  v_gift_limit integer := 0;
  v_daily_access_limit integer := 0;
  v_can_use_backup boolean;
begin
  if v_user_id is null then raise exception 'Musisz się zalogować.'; end if;
  if not public.has_trapmaster_access() then raise exception 'Aktywny dostęp TrapMasters jest wymagany.'; end if;

  if not public.tm_has_role(array['trapcreator','headadmin','owner','trapmasters']) then
    select coalesce(max(case o.package_type
      when 'day' then 3
      when 'week' then 5
      when 'month' then 8
      when 'forever' then 12
      else 0
    end),0)
    into v_package_limit
    from public.orders o
    where o.status = 'approved'
      and (o.expires_at is null or o.expires_at > now())
      and (
        (o.user_id = v_user_id and coalesce(o.is_gift,false) = false)
        or (o.recipient_user_id = v_user_id and coalesce(o.is_gift,false) = true)
      );

    select coalesce(max(case
      when g.days <= 1 then 3
      when g.days <= 7 then 5
      when g.days <= 30 then 8
      else 12
    end),0)
    into v_gift_limit
    from public.gifts g
    where g.user_id = v_user_id
      and g.status = 'active'
      and g.expires_at > now();

    select coalesce(max(case
      when d.expires_at - d.created_at <= interval '24 hours' then 3
      when d.expires_at - d.created_at <= interval '7 days' then 5
      when d.expires_at - d.created_at <= interval '30 days' then 8
      else 12
    end),0)
    into v_daily_access_limit
    from public.daily_access_grants d
    where d.user_id = v_user_id
      and d.expires_at > now();

    v_daily_limit := greatest(v_package_limit, v_gift_limit, v_daily_access_limit);

    if v_daily_limit > 0 then
      select count(*)::integer into v_downloads_today
      from public.tm_download_events
      where user_id = v_user_id
        and downloaded_at >= date_trunc('day', now());

      if v_downloads_today >= v_daily_limit then
        raise exception 'Wykorzystano dzienny limit schematów (%/%). Limit odnowi się następnego dnia.', v_downloads_today, v_daily_limit;
      end if;
    end if;
  end if;

  select coalesce(s.uses_puller,false)=false into v_can_use_backup
  from (select 1) seed left join public.tm_user_settings s on s.user_id=v_user_id;

  if not exists(
    select 1 from public.traps t
    where t.id=p_trap_id and t.published=true
      and (t.collection<>'backup' or coalesce(v_can_use_backup,true))
  ) then
    raise exception 'Nie znaleziono dostępnego trapa lub backupu.';
  end if;

  insert into public.tm_download_events(user_id,trap_id)
  values(v_user_id,p_trap_id);
  insert into public.trap_views(user_id,trap_id)
  values(v_user_id,p_trap_id);
end;
$function$;

revoke all on function public.tm_record_trap_download(uuid) from public, anon;
grant execute on function public.tm_record_trap_download(uuid) to authenticated;