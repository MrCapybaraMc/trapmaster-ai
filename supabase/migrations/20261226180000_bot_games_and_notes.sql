-- Beta only. Notes on traps that only the bot reads, two more games and their rankings.

-- Notes -----------------------------------------------------------------------
-- They are not a column of traps, because everybody can read those.
create table if not exists public.tm_trap_notes (
  trap_id uuid primary key references public.traps(id) on delete cascade,
  note text not null check (char_length(note) between 1 and 1000),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
alter table public.tm_trap_notes enable row level security;
revoke all on public.tm_trap_notes from anon, authenticated;

create or replace function public.tm_can_edit_trap(p_trap uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.traps t where t.id = p_trap
    and (public.tm_has_role(array['admin','headadmin','owner']) or (t.created_by = auth.uid() and public.tm_has_role(array['trapcreator']))));
$$;
revoke all on function public.tm_can_edit_trap(uuid) from public, anon, authenticated;

create or replace function public.tm_set_trap_note(p_trap uuid, p_note text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.tm_can_edit_trap(p_trap) then raise exception 'Nie możesz edytować tego trapa.'; end if;
  if nullif(trim(p_note), '') is null then
    delete from public.tm_trap_notes where trap_id = p_trap;
    return;
  end if;
  insert into public.tm_trap_notes as n (trap_id, note, updated_by) values (p_trap, left(trim(p_note), 1000), auth.uid())
  on conflict (trap_id) do update set note = excluded.note, updated_by = excluded.updated_by, updated_at = now();
end;
$$;
revoke all on function public.tm_set_trap_note(uuid,text) from public, anon;
grant execute on function public.tm_set_trap_note(uuid,text) to authenticated;

create or replace function public.tm_get_trap_note(p_trap uuid)
returns text language sql stable security definer set search_path = ''
as $$
  select n.note from public.tm_trap_notes n where n.trap_id = p_trap and public.tm_can_edit_trap(p_trap);
$$;
revoke all on function public.tm_get_trap_note(uuid) from public, anon;
grant execute on function public.tm_get_trap_note(uuid) to authenticated;

-- The bot asks which traps fit a question. It gets ids back, never the words.
create or replace function public.tm_bot_find_traps(p_question text)
returns table(trap_id uuid, hits bigint) language sql stable security definer set search_path = ''
as $$
  with words as (
    select distinct left(w, 5) as stem from regexp_split_to_table(lower(left(coalesce(p_question, ''), 300)), '[^[:alnum:]]+') w
    where char_length(w) >= 4 and w not in ('trap','trapy','trapa','trapów','traps','jaki','jaka','jakie','jest','mnie','masz','moze','może','chce','chcę','which','what','with','that','this','have','need','want','give','best','najlepszy','polec','potrzebuje','potrzebuję')
    limit 20
  )
  select n.trap_id, count(*) from public.tm_trap_notes n
  join public.traps t on t.id = n.trap_id and t.published and t.collection <> 'backup'
  join words w on position(w.stem in lower(n.note)) > 0
  group by n.trap_id order by 2 desc, 1 limit 5;
$$;
revoke all on function public.tm_bot_find_traps(text) from public;
grant execute on function public.tm_bot_find_traps(text) to anon, authenticated;

-- Tic tac toe with levels -------------------------------------------------------
alter table public.tm_ttt add column if not exists level smallint not null default 1;
do $$
begin
  if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'tm_ttt' and column_name = 'points') then
    alter table public.tm_ttt add column points bigint not null default 0;
    update public.tm_ttt set points = wins;
  end if;
end;
$$;

-- Like tm_ttt_play, with a level: a win is worth 1, 2 or 5 points.
create or replace function public.tm_ttt_move(p_cell integer default null, p_level integer default 1)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); g public.tm_ttt; b text; pick integer; i integer; res text := ''; side text; slip numeric;
begin
  if me is null then raise exception 'Zaloguj się.'; end if;
  insert into public.tm_ttt(user_id) values (me) on conflict do nothing;
  select * into g from public.tm_ttt where user_id = me for update;
  if p_cell is null then
    update public.tm_ttt set board = '---------', active = true, started_at = now(), level = greatest(0, least(2, coalesce(p_level, 1))) where user_id = me;
    return jsonb_build_object('board', '---------', 'result', '');
  end if;
  if not g.active then raise exception 'Zacznij nową grę.'; end if;
  if p_cell not between 1 and 9 or substr(g.board, p_cell, 1) <> '-' then
    return jsonb_build_object('board', g.board, 'result', '');
  end if;
  b := overlay(g.board placing 'X' from p_cell for 1);
  slip := (array[0.6, 0.2, 0])[g.level + 1];
  if public.tm_ttt_winner(b) = 'X' then res := 'win';
  elsif position('-' in b) = 0 then res := 'draw';
  else
    if random() >= slip then
      foreach side in array array['O','X'] loop
        for i in 1..9 loop
          if pick is null and substr(b, i, 1) = '-' and public.tm_ttt_winner(overlay(b placing side from i for 1)) = side then pick := i; end if;
        end loop;
      end loop;
      if pick is null and substr(b, 5, 1) = '-' then pick := 5; end if;
      if pick is null and g.level = 2 then select n into pick from unnest(array[1,3,7,9]) n where substr(b, n, 1) = '-' order by random() limit 1; end if;
    end if;
    if pick is null then
      select n into pick from generate_series(1, 9) n where substr(b, n, 1) = '-' order by random() limit 1;
    end if;
    b := overlay(b placing 'O' from pick for 1);
    if public.tm_ttt_winner(b) = 'O' then res := 'lose';
    elsif position('-' in b) = 0 then res := 'draw';
    end if;
  end if;
  update public.tm_ttt set board = b, active = (res = ''),
    wins = wins + (res = 'win')::integer, losses = losses + (res = 'lose')::integer, draws = draws + (res = 'draw')::integer,
    points = points + case when res = 'win' then (array[1, 2, 5])[g.level + 1] else 0 end
  where user_id = me;
  return jsonb_build_object('board', b, 'result', res);
end;
$$;
revoke all on function public.tm_ttt_move(integer,integer) from public, anon;
grant execute on function public.tm_ttt_move(integer,integer) to authenticated;

-- The other games -------------------------------------------------------------
create table if not exists public.tm_games (
  user_id uuid not null references auth.users(id) on delete cascade,
  game text not null check (game in ('mines','lamps')),
  state jsonb not null default '{}'::jsonb,
  active boolean not null default false,
  wins bigint not null default 0,
  games bigint not null default 0,
  best integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, game)
);
alter table public.tm_games enable row level security;
revoke all on public.tm_games from anon, authenticated;

-- TNT field: 36 tiles, 6 with TNT. The first step is always safe. The board in
-- the answer shows only opened tiles; the TNT comes out when the game is over.
create or replace function public.tm_mines_play(p_cell integer default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); g public.tm_games; mines integer[]; opened integer[]; todo integer[]; cell integer; near integer; res text := ''; board text;
begin
  if me is null then raise exception 'Zaloguj się.'; end if;
  insert into public.tm_games(user_id, game) values (me, 'mines') on conflict do nothing;
  select * into g from public.tm_games where user_id = me and game = 'mines' for update;
  if p_cell is null then
    update public.tm_games set state = '{}', active = true, updated_at = now() where user_id = me and game = 'mines';
    return jsonb_build_object('board', repeat('#', 36), 'result', '');
  end if;
  if not g.active then raise exception 'Zacznij nową grę.'; end if;
  if p_cell not between 0 and 35 then raise exception 'Zły ruch.'; end if;
  mines := array(select jsonb_array_elements_text(g.state->'mines')::integer);
  opened := array(select jsonb_array_elements_text(g.state->'open')::integer);
  if cardinality(mines) = 0 then
    mines := array(select n from generate_series(0, 35) n where abs(n / 6 - p_cell / 6) > 1 or abs(n % 6 - p_cell % 6) > 1 order by random() limit 6);
  end if;
  if p_cell = any(mines) then
    res := 'lose';
  else
    todo := array[p_cell];
    while cardinality(todo) > 0 loop
      cell := todo[1];
      todo := todo[2:];
      continue when cell = any(opened);
      opened := opened || cell;
      select count(*) into near from unnest(mines) m where abs(m / 6 - cell / 6) <= 1 and abs(m % 6 - cell % 6) <= 1;
      if near = 0 then
        todo := todo || array(select n from generate_series(0, 35) n where abs(n / 6 - cell / 6) <= 1 and abs(n % 6 - cell % 6) <= 1 and n <> all(opened));
      end if;
    end loop;
    if cardinality(opened) = 30 then res := 'win'; end if;
  end if;
  select string_agg(case
      when n = any(mines) and res <> '' then '*'
      when n = any(opened) then (select count(*)::text from unnest(mines) m where abs(m / 6 - n / 6) <= 1 and abs(m % 6 - n % 6) <= 1)
      else '#' end, '' order by n) into board from generate_series(0, 35) n;
  update public.tm_games set state = jsonb_build_object('mines', to_jsonb(mines), 'open', to_jsonb(opened)), active = (res = ''),
    wins = wins + (res = 'win')::integer, games = games + (res <> '')::integer, updated_at = now()
  where user_id = me and game = 'mines';
  return jsonb_build_object('board', board, 'result', res);
end;
$$;
revoke all on function public.tm_mines_play(integer) from public, anon;
grant execute on function public.tm_mines_play(integer) to authenticated;

-- Lamps: repeat the order in which four lamps lit up. Every round adds one.
create or replace function public.tm_lamps_play(p_answer text default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare me uuid := auth.uid(); g public.tm_games; seq text; rounds integer;
begin
  if me is null then raise exception 'Zaloguj się.'; end if;
  insert into public.tm_games(user_id, game) values (me, 'lamps') on conflict do nothing;
  select * into g from public.tm_games where user_id = me and game = 'lamps' for update;
  if p_answer is null then
    seq := floor(random() * 4)::integer::text || floor(random() * 4)::integer::text || floor(random() * 4)::integer::text;
    update public.tm_games set state = jsonb_build_object('seq', seq), active = true, updated_at = now() where user_id = me and game = 'lamps';
    return jsonb_build_object('seq', seq, 'round', 0, 'result', '');
  end if;
  if not g.active then raise exception 'Zacznij nową grę.'; end if;
  seq := g.state->>'seq';
  rounds := char_length(seq) - 3;
  -- Nobody can watch and press that fast, so such an answer is not a real one.
  if p_answer <> seq or now() - g.updated_at < char_length(seq) * interval '0.25 seconds' or rounds >= 97 then
    update public.tm_games set active = false, games = games + 1, updated_at = now() where user_id = me and game = 'lamps';
    return jsonb_build_object('seq', '', 'round', rounds, 'result', 'lose', 'best', g.best);
  end if;
  seq := seq || floor(random() * 4)::integer::text;
  update public.tm_games set state = jsonb_build_object('seq', seq), best = greatest(best, rounds + 1), updated_at = now() where user_id = me and game = 'lamps';
  return jsonb_build_object('seq', seq, 'round', rounds + 1, 'result', '');
end;
$$;
revoke all on function public.tm_lamps_play(text) from public, anon;
grant execute on function public.tm_lamps_play(text) to authenticated;

-- One ranking per game, in the shape of tm_rankings.
create or replace function public.tm_game_rankings()
returns jsonb language sql stable security definer set search_path = ''
as $$
with people as (
  select p.user_id, public.tm_public_nick(p.nickname, p.minecraft_nick) as name, p.minecraft_nick::text as mc from public.profiles p
), boards(key, name, mc, value, n) as (
  select 'p_ttt', p.name, p.mc, g.points, g.wins from public.tm_ttt g join people p using (user_id) where g.points > 0
  union all select 'p_mines', p.name, p.mc, g.wins, g.games from public.tm_games g join people p using (user_id) where g.game = 'mines' and g.wins > 0
  union all select 'p_lamps', p.name, p.mc, g.best, g.games from public.tm_games g join people p using (user_id) where g.game = 'lamps' and g.best > 0
), ranked as (
  select b.*, row_number() over (partition by key order by value desc, n, name) as place from boards b
)
select coalesce(jsonb_object_agg(key, list), '{}'::jsonb) from (
  select key, jsonb_agg(jsonb_build_object('name', name, 'mc', mc, 'value', value, 'n', n) order by place) as list
  from ranked where place <= 10 group by key
) q;
$$;
revoke all on function public.tm_game_rankings() from public;
grant execute on function public.tm_game_rankings() to anon, authenticated;

notify pgrst, 'reload schema';
