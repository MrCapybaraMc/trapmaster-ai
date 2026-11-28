begin;

-- One-time consolidation: preserve existing Daily balances while moving them
-- into the currency already used by Daily transfers and the enchant market.
insert into public.daily_points(user_id,balance)
select user_id, greatest(points,0)::bigint
from public.profiles
where points > 0
on conflict(user_id) do update
set balance = public.daily_points.balance + excluded.balance,
    updated_at = now();

update public.profiles
set points = 0, updated_at = now()
where points > 0;

create or replace function public.claim_daily_reward()
returns table(points_awarded integer, points_balance integer, streak_days integer)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'UTC')::date;
  v_last date;
  v_streak integer;
  v_award integer;
  v_balance bigint;
begin
  if v_user_id is null then raise exception 'Zaloguj się, aby odebrać nagrodę.'; end if;
  insert into public.profiles(user_id) values (v_user_id) on conflict (user_id) do nothing;
  select last_daily_claim, daily_streak into v_last, v_streak
  from public.profiles where user_id = v_user_id for update;
  if v_last = v_today then raise exception 'Dzisiejsza nagroda została już odebrana.'; end if;
  if v_last = v_today - 1 then v_streak := coalesce(v_streak, 0) + 1;
  else v_streak := 1;
  end if;
  v_award := case when v_streak >= 14 then 150 when v_streak >= 5 then 100 else 50 end;

  insert into public.daily_points(user_id,balance)
  values(v_user_id,0)
  on conflict(user_id) do nothing;
  update public.daily_points
  set balance = balance + v_award, updated_at = now()
  where user_id = v_user_id
  returning balance into v_balance;

  update public.profiles
  set daily_streak = v_streak,
      last_daily_claim = v_today,
      updated_at = now()
  where user_id = v_user_id;

  points_awarded := v_award;
  points_balance := v_balance::integer;
  streak_days := v_streak;
  return next;
end;
$function$;

create or replace function public.redeem_daily_access()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_balance bigint;
  v_start timestamptz;
  v_expiry timestamptz;
begin
  if v_user_id is null then raise exception 'Zaloguj się, aby wymienić punkty.'; end if;
  insert into public.daily_points(user_id,balance)
  values(v_user_id,0)
  on conflict(user_id) do nothing;
  select balance into v_balance
  from public.daily_points
  where user_id = v_user_id
  for update;
  if v_balance < 2150 then
    raise exception 'Potrzebujesz 2150 Daily Points, aby odebrać 24 godziny dostępu.';
  end if;

  select greatest(now(), coalesce(max(expires_at), now())) into v_start
  from public.daily_access_grants
  where user_id = v_user_id and expires_at > now();
  v_expiry := v_start + interval '24 hours';

  update public.daily_points
  set balance = balance - 2150, updated_at = now()
  where user_id = v_user_id;

  insert into public.daily_access_grants(user_id, points_spent, expires_at)
  values (v_user_id, 2150, v_expiry);
  return jsonb_build_object('success', true, 'points_balance', v_balance - 2150, 'expires_at', v_expiry);
end;
$function$;

create or replace function public.tm_draw_enchant(p_tier text)
returns table(enchant_code text, enchant_level integer, remaining_balance bigint)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_cost bigint;
  v_level_cap integer;
  v_balance bigint;
  v_code text;
  v_level integer;
  v_owned integer;
begin
  if v_user_id is null then raise exception 'Zaloguj się, aby zaklinać enchanty.'; end if;
  v_cost := case p_tier when 'basic' then 350 when 'medium' then 600 when 'best' then 1000 else null end;
  v_level_cap := case p_tier when 'basic' then 2 when 'medium' then 4 when 'best' then 6 else null end;
  if v_cost is null then raise exception 'Nieprawidłowy pakiet zaklinania.'; end if;

  perform pg_advisory_xact_lock(hashtextextended(v_user_id::text,0));

  select coalesce(sum(quantity),0) into v_owned
  from public.tm_user_enchants
  where user_id = v_user_id;
  if v_owned >= 8 then raise exception 'Ekwipunek jest pełny (8/8). Zwolnij miejsce przed kolejnym losowaniem.'; end if;

  insert into public.daily_points(user_id,balance)
  values(v_user_id,0)
  on conflict(user_id) do nothing;
  select balance into v_balance
  from public.daily_points
  where user_id = v_user_id
  for update;
  if v_balance < v_cost then
    raise exception 'Za mało Daily Points. Potrzebujesz % punktów.', v_cost;
  end if;

  select pool.code, pool.level into v_code, v_level
  from (
    select e.code, levels.level
    from (values
      ('discount',5),('duration',6),('premium',3),('enchanter',6),
      ('weakness',6),('daily',6),('lucky',6),('curiosity',3),
      ('trapmaster',0),('capybara',0)
    ) as e(code,max_level)
    cross join lateral generate_series(
      case when e.max_level=0 then 0 else 1 end,
      case when e.max_level=0 then 0 else least(e.max_level,v_level_cap) end
    ) as levels(level)
  ) as pool
  order by random()
  limit 1;

  update public.daily_points
  set balance = balance - v_cost, updated_at = now()
  where user_id = v_user_id
  returning balance into remaining_balance;

  insert into public.tm_user_enchants(user_id,enchant_code,level,quantity)
  values(v_user_id,v_code,v_level,1)
  on conflict(user_id,enchant_code,level)
  do update set quantity = public.tm_user_enchants.quantity + 1, updated_at = now();

  enchant_code := v_code;
  enchant_level := v_level;
  return next;
end;
$function$;

revoke all on function public.tm_draw_enchant(text) from public, anon;
grant execute on function public.tm_draw_enchant(text) to authenticated;
revoke all on function public.claim_daily_reward() from public, anon;
grant execute on function public.claim_daily_reward() to authenticated;
revoke all on function public.redeem_daily_access() from public, anon;
grant execute on function public.redeem_daily_access() to authenticated;

commit;