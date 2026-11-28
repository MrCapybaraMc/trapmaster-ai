-- Resolve PL/pgSQL output-column/column-name ambiguity in the enchant draw.
-- The function body and its authorization remain unchanged.
create or replace function public.tm_draw_enchant(p_tier text)
returns table(enchant_code text, enchant_level integer, remaining_balance bigint)
language plpgsql
security definer
set search_path = ''
as $function$
#variable_conflict use_column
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
