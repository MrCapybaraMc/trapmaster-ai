-- The Owner may look at talks with the bots and at who sent which gift. People are
-- told about it: under the chat and in the form of a gift. Nothing written or sent
-- before that notice becomes visible. Also: music for every mood and game of a bot,
-- and gifts of the Owner's own assistants.
begin;

-- Talks with the bots -------------------------------------------------------------
create table if not exists public.tm_bot_chats (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  bot text not null check (length(bot) <= 40),
  question text not null check (length(question) <= 300),
  answer text not null check (length(answer) <= 1500),
  created_at timestamptz not null default now()
);
create index if not exists tm_bot_chats_time on public.tm_bot_chats (created_at desc);
create index if not exists tm_bot_chats_user on public.tm_bot_chats (user_id, created_at desc);
alter table public.tm_bot_chats enable row level security;
revoke all on public.tm_bot_chats from anon, authenticated;

-- Called only by the chat that shows the notice. Kept for 30 days.
create or replace function public.tm_log_bot_chat(p_bot text, p_question text, p_answer text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or nullif(trim(p_question), '') is null then return; end if;
  delete from public.tm_bot_chats c where c.created_at < now() - interval '30 days';
  if (select count(*) from public.tm_bot_chats c where c.user_id = me and c.created_at > now() - interval '1 day') >= 500 then return; end if;
  insert into public.tm_bot_chats (user_id, bot, question, answer)
  values (me, left(coalesce(p_bot, ''), 40), left(trim(p_question), 300), left(coalesce(p_answer, ''), 1500));
end;
$$;

create or replace function public.tm_owner_chats(p_nick text default null, p_before bigint default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner']) then raise exception 'Brak uprawnień.'; end if;
  return coalesce((select jsonb_agg(q.item order by q.id desc) from (
    select c.id, jsonb_build_object('id', c.id, 'nick', public.tm_nick_of(c.user_id), 'bot', c.bot, 'q', c.question, 'a', c.answer, 'at', c.created_at) as item
    from public.tm_bot_chats c left join public.profiles p on p.user_id = c.user_id
    where c.created_at > now() - interval '30 days' and (p_before is null or c.id < p_before)
      and (nullif(trim(p_nick), '') is null or position(lower(trim(p_nick)) in lower(p.nickname)) > 0)
    order by c.id desc limit 50) q), '[]'::jsonb);
end;
$$;

-- Who sent what ---------------------------------------------------------------------
-- "told" means that the sender was shown the notice before sending.
alter table public.tm_gifts add column if not exists told boolean not null default false;

drop function if exists public.tm_send_gift(text, text, uuid, text, text, boolean, text);
create or replace function public.tm_send_gift(p_kind text, p_nick text, p_item uuid, p_picture text, p_message text, p_incognito boolean, p_alias text, p_told boolean default false) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); who uuid; nick text; most integer := 2; hidden boolean := coalesce(p_incognito, false);
begin
  perform public.tm_artist_only();
  perform pg_advisory_xact_lock(hashtext('tm_gift:' || me::text));
  select p.user_id, p.nickname into who, nick from public.profiles p where lower(trim(p.nickname)) = lower(trim(coalesce(p_nick, '')));
  if who is null then raise exception 'Nie znaleziono konta o takim nicku.'; end if;
  if who = me then raise exception 'Nie możesz wysłać prezentu sobie.'; end if;
  if exists (select 1 from public.tm_account_prefs a where a.user_id = who and a.gifts_off) then raise exception 'Ta osoba nie przyjmuje prezentów.'; end if;
  if hidden and length(trim(coalesce(p_alias, ''))) < 2 then raise exception 'Wpisz pseudonim, którym się podpiszesz.'; end if;
  -- A pseudonym must not look like another account.
  if hidden and exists (select 1 from public.profiles p where lower(trim(p.nickname)) = lower(trim(p_alias)) or lower(trim(p.minecraft_nick)) = lower(trim(p_alias))) then raise exception 'Taki nick ma już ktoś inny. Wybierz inny pseudonim.'; end if;
  if hidden and lower(trim(p_alias)) in ('admin','administrator','headadmin','owner','trapmasters','zapadek','administracja') then raise exception 'Ten nick jest zarezerwowany.'; end if;
  if public.tm_bad_word(concat_ws(' . ', p_message, p_alias)) is not null then raise exception 'Filtr znalazł niedozwolone słowa. Popraw tekst.'; end if;
  if (select count(*) from public.tm_gifts g where g.from_user = me and g.created_at > now() - interval '1 day') >= 20
    or (select count(*) from public.tm_gifts g where g.from_user = me and g.to_user = who and g.created_at > now() - interval '1 day') >= 3 then raise exception 'Za dużo prezentów na dziś. Spróbuj jutro.'; end if;
  if p_kind = 'bot' then
    -- An own bot of an artist, or an assistant for chosen people from the panel of the Owner.
    select case when a.by_artist then a.max_people else 1000 end into most from public.tm_assistants a
    where a.id = p_item and ((a.by_artist and a.created_by = me) or (not a.by_artist and a.builtin is null and a.audience = 'person' and public.tm_has_role(array['owner'])));
    if most is null then raise exception 'Nie ma takiego bota.'; end if;
  elsif p_kind = 'style' then
    if not exists (select 1 from public.tm_styles s where s.id = p_item and s.created_by = me) then raise exception 'Nie ma takiego stylu.'; end if;
  elsif p_kind not in ('avatar','banner') or nullif(p_picture, '') is null then raise exception 'Najpierw coś narysuj.';
  end if;
  if p_kind in ('bot','style') then
    if exists (select 1 from public.tm_gifts g where g.to_user = who and g.status <> 'declined' and coalesce(g.bot_id, g.style_id) = p_item) then raise exception 'Ta osoba już to dostała.'; end if;
    if (select count(distinct g.to_user) from public.tm_gifts g where g.status <> 'declined' and coalesce(g.bot_id, g.style_id) = p_item) >= most then raise exception 'Osiągnięto limit osób. Więcej osób wymaga zgody administracji.'; end if;
  end if;
  insert into public.tm_gifts (from_user, to_user, kind, bot_id, style_id, picture, message, incognito, alias, told)
  values (me, who, p_kind, case when p_kind = 'bot' then p_item end, case when p_kind = 'style' then p_item end, case when p_kind in ('avatar','banner') then p_picture end, left(trim(coalesce(p_message, '')), 300), hidden, case when hidden then left(trim(p_alias), 30) else '' end, coalesce(p_told, false));
  perform public.tm_tell(who, 'gift', case when hidden then 'Masz prezent wysłany incognito' else 'Masz nowy prezent' end, case when hidden then left(trim(p_alias), 30) else public.tm_nick_of(me) end, '/account');
  return nick;
end;
$$;

create or replace function public.tm_owner_gifts(p_nick text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner']) then raise exception 'Brak uprawnień.'; end if;
  return coalesce((select jsonb_agg(q.item order by q.at desc) from (
    select g.created_at as at, jsonb_build_object('id', g.id, 'kind', g.kind, 'name', coalesce(a.name, s.name), 'picture', coalesce(g.picture, a.picture), 'message', g.message, 'status', g.status, 'at', g.created_at,
      'incognito', g.incognito, 'alias', g.alias, 'to', public.tm_nick_of(g.to_user), 'from', case when k.known then public.tm_nick_of(g.from_user) end) as item
    from public.tm_gifts g left join public.tm_assistants a on a.id = g.bot_id left join public.tm_styles s on s.id = g.style_id
      cross join lateral (select not g.incognito or g.told or g.reported_at is not null or g.from_user = auth.uid() as known) k
      left join public.profiles f on f.user_id = g.from_user left join public.profiles t on t.user_id = g.to_user
    where nullif(trim(p_nick), '') is null or position(lower(trim(p_nick)) in lower(t.nickname)) > 0 or (k.known and position(lower(trim(p_nick)) in lower(f.nickname)) > 0)
    order by g.created_at desc limit 100) q), '[]'::jsonb);
end;
$$;

-- Music for every mood and game -------------------------------------------------------
do $$
declare c record;
begin
  for c in select conname from pg_constraint where conrelid = 'public.tm_assistant_media'::regclass and contype = 'c' loop
    execute format('alter table public.tm_assistant_media drop constraint %I', c.conname);
  end loop;
end;
$$;
alter table public.tm_assistant_media
  add constraint tm_assistant_media_slot_check check (slot in ('think','talk','write','win','lose','ttt','four','lamps','music','m_think','m_talk','m_write','m_win','m_lose','m_ttt','m_four','m_lamps')),
  add constraint tm_assistant_media_data_check check (length(data) <= 2800000 and case when slot = 'music' or left(slot, 2) = 'm_'
    then data ~ '^data:audio/(mpeg|mp3|ogg|wav|x-wav|webm|mp4|aac|x-m4a);base64,[A-Za-z0-9+/=]+$'
    else data ~ '^data:(image/(webp|png|jpeg|gif)|video/(mp4|webm));base64,[A-Za-z0-9+/=]+$' end);

do $$
declare f text;
begin
  foreach f in array array['tm_log_bot_chat(text,text,text)','tm_owner_chats(text,bigint)','tm_owner_gifts(text)','tm_send_gift(text,text,uuid,text,text,boolean,text,boolean)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
end;
$$;
notify pgrst, 'reload schema';
commit;
