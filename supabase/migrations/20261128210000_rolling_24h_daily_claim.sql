alter table public.profiles
  add column if not exists last_daily_claim_at timestamptz;

update public.profiles
set last_daily_claim_at = case
  when last_daily_claim >= (now() at time zone 'UTC')::date - 1 then now()
  else last_daily_claim::timestamp at time zone 'UTC'
end
where last_daily_claim is not null
  and last_daily_claim_at is null;

create or replace function public.claim_daily_reward()
returns table(points_awarded integer, points_balance integer, streak_days integer)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := now();
  v_today date := (now() at time zone 'UTC')::date;
  v_last date;
  v_last_at timestamptz;
  v_streak integer;
  v_award integer;
  v_balance bigint;
begin
  if v_user_id is null then raise exception 'Zaloguj się, aby odebrać nagrodę.'; end if;
  insert into public.profiles(user_id) values (v_user_id) on conflict (user_id) do nothing;

  select last_daily_claim, last_daily_claim_at, daily_streak
    into v_last, v_last_at, v_streak
  from public.profiles
  where user_id = v_user_id
  for update;

  if v_last_at is not null and v_last_at > v_now - interval '24 hours' then
    raise exception 'Kolejna nagroda Daily będzie dostępna po upływie 24 godzin od poprzedniego odbioru.';
  end if;

  if v_last_at is not null and v_last_at > v_now - interval '48 hours' then
    v_streak := coalesce(v_streak, 0) + 1;
  else
    v_streak := 1;
  end if;

  v_award := case when v_streak >= 14 then 150 when v_streak >= 5 then 100 else 50 end;

  insert into public.daily_points(user_id,balance)
  values(v_user_id,0)
  on conflict(user_id) do nothing;

  update public.daily_points
  set balance = balance + v_award, updated_at = v_now
  where user_id = v_user_id
  returning balance into v_balance;

  update public.profiles
  set daily_streak = v_streak,
      last_daily_claim = v_today,
      last_daily_claim_at = v_now,
      updated_at = v_now
  where user_id = v_user_id;

  points_awarded := v_award;
  points_balance := v_balance::integer;
  streak_days := v_streak;
  return next;
end;
$function$;

revoke all on function public.claim_daily_reward() from public, anon;
grant execute on function public.claim_daily_reward() to authenticated;