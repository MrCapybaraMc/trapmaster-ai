-- Artists (own chat bots, styles, pictures as gifts), a word filter, the open trap
-- library with moderation, public statistics, banners and the technical break.
begin;

-- Ranks -------------------------------------------------------------------------
alter table public.user_roles drop constraint if exists user_roles_role_check;
alter table public.user_roles add constraint user_roles_role_check check (role in ('owner','headadmin','admin','trapcreator','trapmasters','artist'));

-- The Owner has the rights of every rank.
create or replace function public.tm_has_role(p_roles text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.user_roles r where r.user_id = (select auth.uid()) and (r.role = any(p_roles) or r.role = 'owner'))
    and not public.tm_is_banned((select auth.uid()));
$$;

create or replace function public.tm_grant_role(p_user_id uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  if p_role not in ('owner','headadmin','admin','trapcreator','trapmasters','artist') then raise exception 'Nieprawidłowa ranga.'; end if;
  if p_role = 'owner' then raise exception 'Nie można nadawać rangi Owner.'; end if;
  if p_role = 'headadmin' and not public.tm_has_role(array['owner']) then raise exception 'HeadAdmin nie może nadać tej rangi.'; end if;
  insert into public.user_roles(user_id, role, granted_by) values (p_user_id, p_role, auth.uid()) on conflict do nothing;
  if p_role = 'trapcreator' then
    insert into public.creator_profiles(user_id) values (p_user_id) on conflict (user_id) do nothing;
    insert into public.user_roles(user_id, role, granted_by) values (p_user_id, 'trapmasters', auth.uid()) on conflict do nothing;
  end if;
end;
$$;

-- Technical break -----------------------------------------------------------------
alter table public.tm_launch add column if not exists break_mode text check (break_mode in ('until', 'forever'));
alter table public.tm_launch add column if not exists break_text text not null default '' check (length(break_text) <= 300);
create or replace function public.tm_launch_state() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce((select jsonb_build_object('open', not l.closed or coalesce(l.opens_at <= now(), false), 'opens_at', l.opens_at, 'now', now(), 'break', l.break_mode, 'text', l.break_text) from public.tm_launch l),
                  jsonb_build_object('open', true, 'opens_at', null, 'now', now(), 'break', null, 'text', ''));
$$;
create or replace function public.tm_set_break(p_mode text, p_text text default '') returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner']) then raise exception 'Brak uprawnień.'; end if;
  update public.tm_launch set break_mode = p_mode, break_text = left(trim(coalesce(p_text, '')), 300) where id;
  return public.tm_launch_state();
end;
$$;

-- Word filter ------------------------------------------------------------------------
-- 'any' is found inside words, 'start' at their beginning, 'word' only as a whole word.
create table if not exists public.tm_blocked_words (word text primary key, how text not null check (how in ('any', 'start', 'word')));
alter table public.tm_blocked_words enable row level security;
revoke all on public.tm_blocked_words from anon, authenticated;
-- Small letters without accents. The list and the checked text both go through it.
create or replace function public.tm_fold(p_text text) returns text
language sql immutable set search_path = '' as $$
  select replace(translate(regexp_replace(normalize(lower(p_text), NFD), '[' || chr(768) || '-' || chr(879) || ']', '', 'g'), 'łıøđ', 'liod'), 'ß', 'ss');
$$;
insert into public.tm_blocked_words (how, word)
select distinct on (public.tm_fold(q.w)) q.how, public.tm_fold(q.w) from (
select 'any' as how, unnest(array['fuck','nigger','niggah','kurw','chuj','pierdol','pierdal','jebac','jeban','hurensohn','arschloch','orospu','vaffancul','motherf','пизд','хуй','блядь','блять','підор','пидор']) as w
union all select 'start', unnest(array[
  'nigg','shit','bitch','cunt','whore','slut','faggot','retarded','asshole','dickhead','wanker','tranny','kike',
  'jebie','jebi','zjeb','wyjeb','pojeb','odjeb','rozjeb','dojeb','przyjeb','najeb','pizd','cipk','dziwk','cwel','zasran','gowniar','pedalow','czarnuch','ciapat',
  'fick','fotze','scheiss','wichs','schlampe','missgeburt','kanake','neger','schwuchtel',
  'gilipoll','hijodeput','hijueput','mierd','maricon','pendej','cabron','joder','verga',
  'putain','encul','connard','connass','salope','merde','batard','niquer','negre',
  'cazz','stronz','puttan','merda','frocio','minchia','coglion','negraccio',
  'caralh','foder','fodas','buceta','viado','porra','arrombad',
  'kokot','curak','zmrd','mrdk','picus','hovno','jebat','kurv','buzerant','teplous',
  'klootzak','kankerl','kankerh','neuken','godverd','teringl','kutwijf','nikker',
  'futut','muie','cacat','labagiu','poponar',
  'siktir','sikerim','sikey','yarrak','amcik','ibne','pezevenk','gavat',
  'ебат','ебан','ебал','їбан','їбат','мудак','гандон','курв','сучк','шлюх','ублюд','нігер','ниггер','залуп','мудил','хуе','хуё'])
union all select 'word', unnest(array['fag','fags','pussy','cock','bastard','huj','huje','hujem','cipa','cipe','cipy','ciota','cioty','suka','suki','gowno','gowna','gownem','szmata','puta','puto','putas','culo','fotz','nutte','amk','сука','суки','бля','хер','niga','nigas'])
) q
on conflict (word) do update set how = excluded.how;

-- Gives back the first forbidden word, or null. Knows l33t, accents, stretched
-- letters and words written with spaces between letters.
create or replace function public.tm_bad_word(p_text text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare t text := lower(left(coalesce(p_text, ''), 20000)); w text; hit text;
begin
  t := public.tm_fold(t);
  t := translate(t, '@$€' || chr(8203) || chr(8204) || chr(8205) || chr(173), 'ase');
  -- "k u r w a" and "k.u.r.w.a" become one word.
  t := regexp_replace(t, '(?<=(^|[^[:alnum:]])[[:alnum:]])[ ._*|-]+(?=[[:alnum:]]([^[:alnum:]]|$))', '', 'g');
  foreach w in array regexp_split_to_array(t, '[^[:alnum:]!*]+') loop
    w := rtrim(w, '!*');
    continue when char_length(w) < 2 or w !~ '[[:alpha:]]';
    w := regexp_replace(translate(w, '013457!*', 'oieasti'), '(.)\1{2,}', '\1\1', 'g');
    select b.word into hit from public.tm_blocked_words b
    where case b.how when 'any' then position(b.word in w) > 0 or position(b.word in regexp_replace(w, '(.)\1+', '\1', 'g')) > 0
      when 'start' then w like b.word || '%' or (char_length(b.word) > 4 and regexp_replace(w, '(.)\1+', '\1', 'g') like b.word || '%')
      else w = b.word end limit 1;
    if hit is not null then return hit; end if;
  end loop;
  return null;
end;
$$;

-- Lets a form say at once that a text will not pass.
create or replace function public.tm_text_ok(p_text text) returns boolean
language sql stable security definer set search_path = '' as $$ select public.tm_bad_word(p_text) is null; $$;

create or replace function public.tm_tell(p_user uuid, p_kind text, p_title text, p_body text, p_href text) returns void
language sql security definer set search_path = '' as $$
  insert into public.tm_notifications(user_id, kind, title, body, href) values (p_user, p_kind, p_title, left(p_body, 300), p_href);
$$;
create or replace function public.tm_tell_staff(p_title text, p_body text) returns void
language sql security definer set search_path = '' as $$
  insert into public.tm_notifications(user_id, kind, title, body, href)
  select distinct r.user_id, 'review_queue', p_title, left(p_body, 300), '/update-1/admin' from public.user_roles r
  where r.role in ('admin','headadmin','owner') and r.user_id is distinct from auth.uid();
$$;
create or replace function public.tm_nick_of(p_user uuid) returns text
language sql stable security definer set search_path = '' as $$
  select coalesce((select public.tm_public_nick(p.nickname, p.minecraft_nick) from public.profiles p where p.user_id = p_user), 'Gracz');
$$;

-- Bots of artists -----------------------------------------------------------------------
alter table public.tm_assistants drop constraint if exists tm_assistants_audience_check;
alter table public.tm_assistants add constraint tm_assistants_audience_check check (audience in ('owner','person','everyone','creators','artists','staff'));
alter table public.tm_assistants drop constraint if exists tm_assistants_builtin_check;
alter table public.tm_assistants add constraint tm_assistants_builtin_check check (builtin in ('soul', 'claude'));
alter table public.tm_assistants
  add column if not exists by_artist boolean not null default false,
  add column if not exists wanted text check (wanted in ('everyone','creators','artists','staff','many')),
  add column if not exists max_people integer not null default 2,
  add column if not exists behaviour jsonb not null default '{}'::jsonb check (jsonb_typeof(behaviour) = 'object' and length(behaviour::text) <= 12000),
  add column if not exists place jsonb not null default '{}'::jsonb check (jsonb_typeof(place) = 'object' and length(place::text) <= 300),
  add column if not exists note text not null default '',
  add column if not exists rev integer not null default 1;
insert into public.tm_assistants (name, builtin, audience) values ('Claude', 'claude', 'owner') on conflict (builtin) do nothing;

-- Pictures for moods and games, and music. Apart from the row, because they are
-- needed only by the person who talks with this bot.
create table if not exists public.tm_assistant_media (
  assistant_id uuid not null references public.tm_assistants (id) on delete cascade,
  slot text not null check (slot in ('think','talk','write','win','lose','ttt','four','lamps','music')),
  data text not null check (length(data) <= 2800000 and case when slot = 'music'
    then data ~ '^data:audio/(mpeg|mp3|ogg|wav|x-wav|webm|mp4|aac|x-m4a);base64,[A-Za-z0-9+/=]+$'
    else data ~ '^data:(image/(webp|png|jpeg|gif)|video/(mp4|webm));base64,[A-Za-z0-9+/=]+$' end),
  primary key (assistant_id, slot)
);
alter table public.tm_assistant_media enable row level security;
revoke all on public.tm_assistant_media from anon, authenticated;

create or replace function public.tm_may_use_bot(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tm_assistants a where a.id = p_id and not public.tm_is_banned((select auth.uid())) and (
    a.audience = 'everyone'
    or a.created_by = (select auth.uid())
    or (not a.by_artist and public.tm_has_role(array['owner']))
    or (a.audience = 'creators' and public.tm_has_role(array['trapcreator']))
    or (a.audience = 'artists' and public.tm_has_role(array['artist']))
    or (a.audience = 'staff' and public.tm_has_role(array['admin','headadmin']))
    or (a.audience = 'person' and exists (select 1 from public.tm_assistant_access x where x.assistant_id = a.id and x.user_id = (select auth.uid()))
        -- After a change a bot for many people waits for a new approval.
        and (not a.by_artist or (select count(*) from public.tm_assistant_access x where x.assistant_id = a.id) <= a.max_people))));
$$;

drop function if exists public.tm_my_assistants();
create function public.tm_my_assistants() returns table (id uuid, name text, description text, picture text, builtin text, behaviour jsonb, place jsonb, slots text[])
language sql stable security definer set search_path = '' as $$
  select a.id, a.name, a.description, a.picture, a.builtin, a.behaviour, a.place,
    coalesce((select array_agg(m.slot) from public.tm_assistant_media m where m.assistant_id = a.id), '{}')
  from public.tm_assistants a where public.tm_may_use_bot(a.id)
  order by a.builtin nulls last, a.created_by is not distinct from (select auth.uid()) desc, a.created_at desc limit 40;
$$;
create or replace function public.tm_bot_media(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_object_agg(m.slot, m.data), '{}'::jsonb) from public.tm_assistant_media m
  where m.assistant_id = p_id and (public.tm_may_use_bot(p_id)
    or (public.tm_has_role(array['admin','headadmin','owner']) and exists (select 1 from public.tm_assistants a where a.id = p_id and a.wanted is not null)));
$$;

-- The panel of the Owner keeps to bots that are not somebody's private ones.
create or replace function public.tm_list_assistants() returns table (id uuid, name text, description text, picture text, builtin text, audience text, people jsonb)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  return query select a.id, a.name, a.description, a.picture, a.builtin, a.audience,
      case when a.by_artist then '[]'::jsonb else coalesce((select jsonb_agg(jsonb_build_object('id', x.user_id, 'nick', coalesce(p.nickname, '?')) order by p.nickname) from public.tm_assistant_access x left join public.profiles p on p.user_id = x.user_id where x.assistant_id = a.id), '[]'::jsonb) end
    from public.tm_assistants a where (a.audience <> 'owner' or public.tm_has_role(array['owner'])) and (not a.by_artist or a.audience <> 'person') order by a.builtin nulls last, a.created_at;
end;
$$;

create or replace function public.tm_artist_only() returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['artist']) then raise exception 'To jest dostępne dla Artystów.'; end if;
end;
$$;

create or replace function public.tm_studio_bots() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'name', a.name, 'description', a.description, 'picture', a.picture, 'behaviour', a.behaviour, 'place', a.place,
      'audience', a.audience, 'wanted', a.wanted, 'max', a.max_people, 'note', a.note,
      'slots', (select coalesce(jsonb_agg(m.slot), '[]'::jsonb) from public.tm_assistant_media m where m.assistant_id = a.id)) order by a.created_at desc), '[]'::jsonb)
  from public.tm_assistants a where a.created_by = auth.uid() and a.by_artist;
$$;

create or replace function public.tm_save_bot(p_id uuid, p_name text, p_description text, p_picture text, p_behaviour jsonb, p_place jsonb, p_wanted text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; me uuid := auth.uid(); staff boolean := public.tm_has_role(array['admin','headadmin','owner']); ask text := nullif(p_wanted, ''); old public.tm_assistants;
begin
  perform public.tm_artist_only();
  if length(trim(coalesce(p_name, ''))) not between 2 and 30 then raise exception 'Nazwa musi mieć od 2 do 30 znaków.'; end if;
  if public.tm_bad_word(concat_ws(' . ', p_name, p_description, p_behaviour::text)) is not null then raise exception 'Filtr znalazł niedozwolone słowa. Popraw tekst.'; end if;
  if p_id is null then
    if (select count(*) from public.tm_assistants a where a.created_by = me and a.by_artist) >= 15 then raise exception 'Możesz mieć najwyżej 15 botów.'; end if;
    insert into public.tm_assistants (name, description, picture, audience, created_by, by_artist, behaviour, place)
    values (trim(p_name), left(trim(coalesce(p_description, '')), 300), nullif(p_picture, ''), 'person', me, true, coalesce(p_behaviour, '{}'), coalesce(p_place, '{}')) returning id into v;
  else
    select * into old from public.tm_assistants a where a.id = p_id and a.created_by = me and a.by_artist for update;
    if old.id is null then raise exception 'Nie ma takiego bota.'; end if;
    update public.tm_assistants a set name = trim(p_name), description = left(trim(coalesce(p_description, '')), 300), rev = a.rev + 1,
      picture = case when p_picture is null then a.picture else nullif(p_picture, '') end, behaviour = coalesce(p_behaviour, '{}'), place = coalesce(p_place, '{}') where a.id = p_id;
    v := p_id;
  end if;
  -- What others can see has to be looked at first, also after every change.
  update public.tm_assistants a set note = '',
    audience = case when staff and ask is not null and ask <> 'many' then ask else 'person' end,
    max_people = case when staff and ask = 'many' then 25 else 2 end,
    wanted = case when staff then null else ask end where a.id = v;
  if ask is not null and not staff and old.wanted is null then perform public.tm_tell_staff('Bot czeka na zatwierdzenie', trim(p_name)); end if;
  return v;
end;
$$;

create or replace function public.tm_save_bot_media(p_id uuid, p_slot text, p_data text) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.tm_assistants; staff boolean := public.tm_has_role(array['admin','headadmin','owner']);
begin
  perform public.tm_artist_only();
  select * into a from public.tm_assistants x where x.id = p_id and x.created_by = auth.uid() and x.by_artist for update;
  if a.id is null then raise exception 'Nie ma takiego bota.'; end if;
  if nullif(p_data, '') is null then delete from public.tm_assistant_media m where m.assistant_id = p_id and m.slot = p_slot;
  else
    insert into public.tm_assistant_media (assistant_id, slot, data) values (p_id, p_slot, p_data) on conflict (assistant_id, slot) do update set data = excluded.data;
    if (select sum(length(m.data)) from public.tm_assistant_media m where m.assistant_id = p_id) > 9000000 then raise exception 'Obrazki i muzyka jednego bota mogą mieć razem najwyżej 6 MB.'; end if;
  end if;
  update public.tm_assistants x set rev = x.rev + 1 where x.id = p_id;
  if not staff and (a.audience <> 'person' or a.max_people > 2) then
    update public.tm_assistants x set wanted = case when a.audience <> 'person' then a.audience else 'many' end, audience = 'person', max_people = 2 where x.id = p_id;
    perform public.tm_tell_staff('Bot czeka na zatwierdzenie', a.name);
  end if;
end;
$$;
create or replace function public.tm_delete_bot(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.tm_assistants a where a.id = p_id and a.created_by = auth.uid() and a.by_artist;
  if not found then raise exception 'Nie ma takiego bota.'; end if;
end;
$$;

-- Styles of artists ------------------------------------------------------------------------
create table if not exists public.tm_styles (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(name) between 2 and 30),
  spec jsonb not null check (jsonb_typeof(spec) = 'object' and length(spec::text) <= 1500000),
  audience text not null default 'person' check (audience in ('person','everyone','creators','artists','staff')),
  wanted text check (wanted in ('everyone','creators','artists','staff')),
  note text not null default '',
  rev integer not null default 1,
  created_at timestamptz not null default now()
);
create table if not exists public.tm_style_access (
  style_id uuid not null references public.tm_styles (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  primary key (style_id, user_id)
);
alter table public.tm_styles enable row level security;
alter table public.tm_style_access enable row level security;
revoke all on public.tm_styles, public.tm_style_access from anon, authenticated;

create or replace function public.tm_may_use_style(p_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.tm_styles s where s.id = p_id and not public.tm_is_banned((select auth.uid())) and (
    s.audience = 'everyone' or s.created_by = (select auth.uid())
    or (s.audience = 'creators' and public.tm_has_role(array['trapcreator'])) or (s.audience = 'artists' and public.tm_has_role(array['artist']))
    or (s.audience = 'staff' and public.tm_has_role(array['admin','headadmin']))
    or exists (select 1 from public.tm_style_access x where x.style_id = s.id and x.user_id = (select auth.uid()))));
$$;
create or replace function public.tm_my_styles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(q.item), '[]'::jsonb) from (
    select jsonb_build_object('id', s.id, 'name', s.name, 'mine', coalesce(s.created_by = auth.uid(), false), 'h', s.spec -> 'h', 's', s.spec -> 's',
      'by', case when s.audience <> 'person' then public.tm_nick_of(s.created_by) end, 'audience', s.audience,
      'wanted', case when s.created_by = auth.uid() then s.wanted end, 'note', case when s.created_by = auth.uid() then s.note end) as item
    from public.tm_styles s where public.tm_may_use_style(s.id) order by coalesce(s.created_by = auth.uid(), false) desc, s.created_at desc limit 60) q;
$$;
create or replace function public.tm_style(p_id uuid) returns jsonb
language sql stable security definer set search_path = '' as $$ select s.spec from public.tm_styles s where s.id = p_id and public.tm_may_use_style(p_id); $$;

create or replace function public.tm_save_style(p_id uuid, p_name text, p_spec jsonb, p_wanted text default null) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; staff boolean := public.tm_has_role(array['admin','headadmin','owner']); ask text := nullif(p_wanted, '');
begin
  perform public.tm_artist_only();
  if length(trim(coalesce(p_name, ''))) not between 2 and 30 then raise exception 'Nazwa musi mieć od 2 do 30 znaków.'; end if;
  if public.tm_bad_word(p_name) is not null then raise exception 'Filtr znalazł niedozwolone słowa. Popraw tekst.'; end if;
  -- Only drawings may be inside: no addresses and no code.
  if exists (select 1 from jsonb_path_query(p_spec, 'strict $.**') j where jsonb_typeof(j) = 'string' and j #>> '{}' !~ '^(data:image/(png|webp);base64,[A-Za-z0-9+/=]+|#[0-9a-fA-F]{6}|[a-z]{0,12})$') then raise exception 'Styl zawiera niedozwolone dane.'; end if;
  if p_id is null then
    if (select count(*) from public.tm_styles s where s.created_by = auth.uid()) >= 15 then raise exception 'Możesz mieć najwyżej 15 stylów.'; end if;
    insert into public.tm_styles (created_by, name, spec) values (auth.uid(), trim(p_name), p_spec) returning id into v;
  else
    update public.tm_styles s set name = trim(p_name), spec = p_spec, rev = s.rev + 1 where s.id = p_id and s.created_by = auth.uid() returning s.id into v;
    if v is null then raise exception 'Nie ma takiego stylu.'; end if;
  end if;
  update public.tm_styles s set note = '', audience = case when staff then coalesce(ask, 'person') else 'person' end, wanted = case when staff then null else ask end where s.id = v;
  if ask is not null and not staff then perform public.tm_tell_staff('Styl czeka na zatwierdzenie', trim(p_name)); end if;
  return v;
end;
$$;
create or replace function public.tm_delete_style(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.tm_styles s where s.id = p_id and s.created_by = auth.uid();
  if not found then raise exception 'Nie ma takiego stylu.'; end if;
end;
$$;

-- Gifts --------------------------------------------------------------------------------------
create table if not exists public.tm_account_prefs (
  user_id uuid primary key references auth.users (id) on delete cascade,
  stats_public boolean not null default false,
  gifts_off boolean not null default false
);
alter table public.tm_account_prefs enable row level security;
revoke all on public.tm_account_prefs from anon, authenticated;

create table if not exists public.tm_gifts (
  id uuid primary key default gen_random_uuid(),
  from_user uuid not null references auth.users (id) on delete cascade,
  to_user uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('bot','style','avatar','banner')),
  bot_id uuid references public.tm_assistants (id) on delete cascade,
  style_id uuid references public.tm_styles (id) on delete cascade,
  picture text check (picture is null or (length(picture) <= 700000 and picture ~ '^data:image/(webp|png);base64,[A-Za-z0-9+/=]+$')),
  message text not null default '' check (length(message) <= 300),
  incognito boolean not null default false,
  alias text not null default '' check (length(alias) <= 30),
  status text not null default 'sent' check (status in ('sent','accepted','declined')),
  report text not null default '',
  reported_at timestamptz,
  created_at timestamptz not null default now(),
  check ((kind = 'bot') = (bot_id is not null) and (kind = 'style') = (style_id is not null) and (kind in ('avatar','banner')) = (picture is not null))
);
create index if not exists tm_gifts_to on public.tm_gifts (to_user, created_at desc);
create index if not exists tm_gifts_from on public.tm_gifts (from_user, created_at desc);
alter table public.tm_gifts enable row level security;
revoke all on public.tm_gifts from anon, authenticated;

create or replace function public.tm_send_gift(p_kind text, p_nick text, p_item uuid, p_picture text, p_message text, p_incognito boolean, p_alias text) returns text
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
    select a.max_people into most from public.tm_assistants a where a.id = p_item and a.created_by = me and a.by_artist;
    if most is null then raise exception 'Nie ma takiego bota.'; end if;
  elsif p_kind = 'style' then
    if not exists (select 1 from public.tm_styles s where s.id = p_item and s.created_by = me) then raise exception 'Nie ma takiego stylu.'; end if;
  elsif p_kind not in ('avatar','banner') or nullif(p_picture, '') is null then raise exception 'Najpierw coś narysuj.';
  end if;
  if p_kind in ('bot','style') then
    if exists (select 1 from public.tm_gifts g where g.to_user = who and g.status <> 'declined' and coalesce(g.bot_id, g.style_id) = p_item) then raise exception 'Ta osoba już to dostała.'; end if;
    if (select count(distinct g.to_user) from public.tm_gifts g where g.status <> 'declined' and coalesce(g.bot_id, g.style_id) = p_item) >= most then raise exception 'Osiągnięto limit osób. Więcej osób wymaga zgody administracji.'; end if;
  end if;
  insert into public.tm_gifts (from_user, to_user, kind, bot_id, style_id, picture, message, incognito, alias)
  values (me, who, p_kind, case when p_kind = 'bot' then p_item end, case when p_kind = 'style' then p_item end, case when p_kind in ('avatar','banner') then p_picture end, left(trim(coalesce(p_message, '')), 300), hidden, case when hidden then left(trim(p_alias), 30) else '' end);
  perform public.tm_tell(who, 'gift', case when hidden then 'Masz prezent wysłany incognito' else 'Masz nowy prezent' end, case when hidden then left(trim(p_alias), 30) else public.tm_nick_of(me) end, '/account');
  return nick;
end;
$$;

create or replace function public.tm_my_gifts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(q.item), '[]'::jsonb) from (
    select jsonb_build_object('id', g.id, 'kind', g.kind, 'from', case when g.incognito then g.alias else public.tm_nick_of(g.from_user) end, 'incognito', g.incognito, 'message', g.message,
      'name', coalesce(a.name, s.name), 'picture', coalesce(g.picture, a.picture), 'status', g.status, 'reported', g.reported_at is not null, 'at', g.created_at) as item
    from public.tm_gifts g left join public.tm_assistants a on a.id = g.bot_id left join public.tm_styles s on s.id = g.style_id
    where g.to_user = auth.uid() order by g.created_at desc limit 40) q;
$$;
create or replace function public.tm_sent_gifts() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(q.item), '[]'::jsonb) from (
    select jsonb_build_object('id', g.id, 'kind', g.kind, 'to', public.tm_nick_of(g.to_user), 'incognito', g.incognito, 'alias', g.alias, 'name', coalesce(a.name, s.name), 'status', g.status, 'at', g.created_at) as item
    from public.tm_gifts g left join public.tm_assistants a on a.id = g.bot_id left join public.tm_styles s on s.id = g.style_id
    where g.from_user = auth.uid() order by g.created_at desc limit 60) q;
$$;
create or replace function public.tm_answer_gift(p_id uuid, p_accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare g public.tm_gifts;
begin
  if not public.has_trapmaster_access() then raise exception 'Zaloguj się.'; end if;
  select * into g from public.tm_gifts x where x.id = p_id and x.to_user = auth.uid() for update;
  if g.id is null then raise exception 'Nie ma takiego prezentu.'; end if;
  if p_accept and g.reported_at is not null then raise exception 'Ten prezent jest zgłoszony.'; end if;
  if p_accept and g.status = 'declined' and g.kind in ('bot','style') then raise exception 'Ten prezent jest już odrzucony.'; end if;
  update public.tm_gifts x set status = case when p_accept then 'accepted' else 'declined' end where x.id = p_id;
  if g.kind = 'bot' then
    if p_accept then insert into public.tm_assistant_access (assistant_id, user_id, granted_by) values (g.bot_id, g.to_user, g.from_user) on conflict do nothing;
    else delete from public.tm_assistant_access x where x.assistant_id = g.bot_id and x.user_id = g.to_user; end if;
  elsif g.kind = 'style' then
    if p_accept then insert into public.tm_style_access (style_id, user_id) values (g.style_id, g.to_user) on conflict do nothing;
    else delete from public.tm_style_access x where x.style_id = g.style_id and x.user_id = g.to_user; end if;
  end if;
end;
$$;
create or replace function public.tm_report_gift(p_id uuid, p_why text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.tm_gifts g set reported_at = now(), report = left(trim(coalesce(p_why, '')), 300) where g.id = p_id and g.to_user = auth.uid() and g.reported_at is null;
  if not found then raise exception 'Ten prezent jest już zgłoszony.'; end if;
  perform public.tm_answer_gift(p_id, false);
  perform public.tm_tell_staff('Zgłoszono prezent', left(trim(coalesce(p_why, '')), 200));
end;
$$;

-- Accounts: banner, statistics --------------------------------------------------------------
alter table public.profiles add column if not exists banner_url text;
alter table public.profiles drop constraint if exists profiles_banner_url_safe;
alter table public.profiles add constraint profiles_banner_url_safe check (banner_url is null or (length(banner_url) <= 400 and banner_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/avatars/[A-Za-z0-9./_?=-]+$'));
grant select (banner_url), update (banner_url) on public.profiles to authenticated;

create or replace function public.tm_my_prefs(p_stats boolean default null, p_gifts_off boolean default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return '{}'::jsonb; end if;
  if p_stats is not null or p_gifts_off is not null then
    insert into public.tm_account_prefs as a (user_id, stats_public, gifts_off) values (auth.uid(), coalesce(p_stats, false), coalesce(p_gifts_off, false))
    on conflict (user_id) do update set stats_public = coalesce(p_stats, a.stats_public), gifts_off = coalesce(p_gifts_off, a.gifts_off);
  end if;
  return coalesce((select jsonb_build_object('stats', a.stats_public, 'gifts_off', a.gifts_off) from public.tm_account_prefs a where a.user_id = auth.uid()), '{"stats":false,"gifts_off":false}'::jsonb);
end;
$$;

create or replace function public.tm_account_stats(p_nick text default null) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare who uuid; p public.profiles; shown boolean; me uuid := auth.uid();
begin
  if nullif(trim(p_nick), '') is null then who := me;
  else select x.user_id into who from public.profiles x where lower(trim(x.nickname)) = lower(trim(p_nick)) and position('@' in x.nickname) = 0; end if;
  if who is null then return null; end if;
  select * into p from public.profiles x where x.user_id = who;
  shown := coalesce((select a.stats_public from public.tm_account_prefs a where a.user_id = who), false);
  return jsonb_build_object('nick', public.tm_public_nick(p.nickname, p.minecraft_nick), 'mc', p.minecraft_nick, 'avatar', p.avatar_url, 'banner', p.banner_url, 'colour', p.banner, 'bio', p.bio, 'public', shown, 'mine', who is not distinct from me,
    'roles', (select coalesce(jsonb_agg(r.role), '[]'::jsonb) from public.user_roles r where r.user_id = who),
    'stats', case when shown or who is not distinct from me or public.tm_has_role(array['owner','headadmin']) then jsonb_build_array(
      jsonb_build_array('Czas na stronie', 'time', (select coalesce(sum(a.seconds), 0) from public.tm_active_time a where a.user_id = who)),
      jsonb_build_array('Pobrane trapy', 'count', (select count(distinct (d.trap_id, d.downloaded_at::date)) from public.tm_download_events d where d.user_id = who)),
      jsonb_build_array('Wystawione opinie', 'count', (select count(*) from public.trap_reviews r where r.user_id = who)),
      jsonb_build_array('Polubione trapy', 'count', (select count(*) from public.trap_likes l where l.user_id = who)),
      jsonb_build_array('Wiadomości do bota', 'count', (select coalesce(sum(b.total), 0) from public.tm_bot_messages b where b.user_id = who)),
      jsonb_build_array('Punkty: kółko i krzyżyk', 'count', (select coalesce(sum(g.points), 0) from public.tm_ttt g where g.user_id = who)),
      jsonb_build_array('Punkty: cztery w rzędzie', 'count', (select coalesce(sum(g.points), 0) from public.tm_games g where g.user_id = who and g.game = 'four')),
      jsonb_build_array('Rekord: lampy redstone', 'count', (select coalesce(max(g.best), 0) from public.tm_games g where g.user_id = who and g.game = 'lamps')),
      jsonb_build_array('Dodane trapy', 'count', (select count(*) from public.traps t where t.published and coalesce(t.author_user_id, t.created_by) = who)),
      jsonb_build_array('Pobrania moich trapów', 'count', (select count(distinct (d.user_id, d.trap_id, d.downloaded_at::date)) from public.tm_download_events d join public.traps t on t.id = d.trap_id where t.published and coalesce(t.author_user_id, t.created_by) = who and d.user_id <> who)),
      jsonb_build_array('Polubienia moich trapów', 'count', (select count(*) from public.trap_likes l join public.traps t on t.id = l.trap_id where t.published and coalesce(t.author_user_id, t.created_by) = who)),
      jsonb_build_array('Opublikowane boty i style', 'count', (select count(*) from public.tm_assistants a where a.created_by = who and a.by_artist and a.audience <> 'person') + (select count(*) from public.tm_styles s where s.created_by = who and s.audience <> 'person'))
    ) end);
end;
$$;

-- Open trap library -----------------------------------------------------------------------------
alter table public.traps drop constraint if exists traps_collection_check;
alter table public.traps add constraint traps_collection_check check (collection in ('traps','library','backup','open'));
alter table public.traps
  add column if not exists image_url text check (image_url is null or image_url ~ '^https://[a-z0-9]+\.supabase\.co/storage/v1/object/public/open-media/[A-Za-z0-9./_-]+$'),
  add column if not exists open_state text check (open_state in ('pending','approved','rejected')),
  add column if not exists open_flags text[] not null default '{}',
  add column if not exists open_hash text,
  add column if not exists open_note text not null default '';
-- One schematic can be shared once, so nobody floods the library with copies.
create unique index if not exists traps_open_hash on public.traps (open_hash) where collection = 'open' and open_state <> 'rejected';
create table if not exists public.tm_open_reports (
  trap_id uuid not null references public.traps (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  why text not null default '',
  created_at timestamptz not null default now(),
  primary key (trap_id, user_id)
);
alter table public.tm_open_reports enable row level security;
revoke all on public.tm_open_reports from anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('open-media', 'open-media', true, 15728640, array['image/png','image/jpeg','image/webp','image/gif','video/mp4','video/webm']) on conflict (id) do nothing;
insert into storage.buckets (id, name, public, file_size_limit) values ('open-files', 'open-files', false, 10485760) on conflict (id) do nothing;

create or replace function public.tm_open_now() returns boolean
language sql stable security definer set search_path = '' as $$
  select now() >= '2027-01-01 00:00:00+01'::timestamptz or public.tm_has_role(array['trapcreator','admin','headadmin','owner']);
$$;
create or replace function public.tm_open_upload_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select public.has_trapmaster_access() and public.tm_open_now() and (select count(*) from storage.objects o
    where o.bucket_id in ('open-media','open-files') and (storage.foldername(o.name))[1] = auth.uid()::text and o.created_at > now() - interval '1 day') < 12;
$$;
drop policy if exists "TM open uploads" on storage.objects;
drop policy if exists "TM open files read" on storage.objects;
drop policy if exists "TM open files delete" on storage.objects;
create policy "TM open uploads" on storage.objects for insert to authenticated
with check (bucket_id in ('open-media','open-files') and (storage.foldername(name))[1] = (select auth.uid())::text and (select public.tm_open_upload_ok()));
create policy "TM open files read" on storage.objects for select to authenticated
using (bucket_id in ('open-media','open-files') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.tm_has_role(array['admin','headadmin','owner']))
  or ((select public.has_trapmaster_access()) and exists (select 1 from public.traps t where t.schematic_path = name and t.collection = 'open' and t.published))));
create policy "TM open files delete" on storage.objects for delete to authenticated
using (bucket_id in ('open-media','open-files') and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.tm_has_role(array['admin','headadmin','owner']))));

create or replace function public.tm_add_open_trap(p jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); flags text[] := '{}'; staff boolean := public.tm_has_role(array['admin','headadmin','owner']); fresh boolean; state text; v uuid;
  title text := trim(coalesce(p ->> 'title', '')); about text := trim(coalesce(p ->> 'description', '')); file text := p ->> 'schematic_path'; media text := p ->> 'media_path'; film boolean;
  words text[];
begin
  if not public.has_trapmaster_access() then raise exception 'Zaloguj się.'; end if;
  if not public.tm_open_now() then raise exception 'Otwarta biblioteka rusza 1 stycznia 2027.'; end if;
  perform pg_advisory_xact_lock(hashtext('tm_open:' || me::text));
  if length(title) not between 3 and 80 then raise exception 'Nazwa trapa musi mieć od 3 do 80 znaków.'; end if;
  if length(about) not between 20 and 600 then raise exception 'Opis musi mieć od 20 do 600 znaków.'; end if;
  if coalesce(file, '') !~* ('^' || me::text || '/[a-z0-9-]+\.(schem|schematic|litematic|lit|mcworld|mcstructure|nbt)$') or not exists (select 1 from storage.objects o where o.bucket_id = 'open-files' and o.name = file) then raise exception 'Dodaj plik schematu.'; end if;
  if coalesce(media, '') !~ ('^' || me::text || '/[a-z0-9-]+\.(png|jpg|webp|gif|mp4|webm)$') or not exists (select 1 from storage.objects o where o.bucket_id = 'open-media' and o.name = media) then raise exception 'Dodaj zdjęcie albo nagranie trapa.'; end if;
  if coalesce(p ->> 'hash', '') !~ '^[0-9a-f]{64}$' then raise exception 'Dodaj plik schematu.'; end if;
  if exists (select 1 from public.traps t where t.collection = 'open' and t.open_hash = p ->> 'hash' and t.open_state <> 'rejected') then raise exception 'Ten schemat jest już w bibliotece.'; end if;
  if not staff then
    if (select count(*) from public.traps t where t.created_by = me and t.collection = 'open' and t.created_at > now() - interval '1 day') >= 3 then raise exception 'Możesz dodać najwyżej 3 trapy dziennie.'; end if;
    if exists (select 1 from public.traps t where t.created_by = me and t.collection = 'open' and t.created_at > now() - interval '5 minutes') then raise exception 'Poczekaj 5 minut przed dodaniem kolejnego trapa.'; end if;
    if (select count(*) from public.traps t where t.created_by = me and t.collection = 'open' and t.open_state = 'pending') >= 3 then raise exception 'Masz już 3 trapy czekające na sprawdzenie.'; end if;
  end if;
  -- A recording cannot be listened to by the filter, so the first trap of every
  -- account is looked at by a person. So is everything the scan is not sure about.
  fresh := not staff and not exists (select 1 from public.traps t where t.created_by = me and t.collection = 'open' and t.open_state = 'approved');
  if fresh then flags := flags || 'first'::text; end if;
  if public.tm_bad_word(concat_ws(' . ', title, about, p ->> 'file_name')) is not null then flags := flags || 'words'::text; end if;
  if concat_ws(' ', title, about) ~* '(https?://|www\.|discord\.(gg|com)|\.(com|net|xyz|ru|gg)\M)' then flags := flags || 'link'::text; end if;
  if coalesce(p ->> 'looks', '') <> 'trap' then flags := flags || 'scan'::text; end if;
  state := case when flags = '{}' or staff then 'approved' else 'pending' end;
  film := media ~ '\.(mp4|webm)$';
  words := array(select jsonb_array_elements_text(case when jsonb_typeof(p -> 'armor_types') = 'array' then p -> 'armor_types' else '[]' end) limit 10);
  insert into public.traps (title, description, collection, created_by, author_user_id, author_name, published, open_state, open_flags, open_hash, schematic_path, trap_type, armor_types, puller_fit, totems_fit, feather_fit, image_url, video_url)
  values (title, about, 'open', me, me, left(public.tm_nick_of(me), 60), state = 'approved', state, flags, p ->> 'hash', file, 'standard',
    array(select left(w, 40) from unnest(words) w),
    case when p ->> 'puller_fit' in ('yes','no') then p ->> 'puller_fit' else 'any' end, case when p ->> 'totems_fit' in ('yes','no') then p ->> 'totems_fit' else 'any' end, case when p ->> 'feather_fit' in ('yes','no') then p ->> 'feather_fit' else 'any' end,
    case when not film then 'https://owzyzfltwronhxbsrccd.supabase.co/storage/v1/object/public/open-media/' || media end,
    case when film then 'https://owzyzfltwronhxbsrccd.supabase.co/storage/v1/object/public/open-media/' || media end) returning id into v;
  if state = 'pending' then perform public.tm_tell_staff('Trap czeka na zatwierdzenie', title); end if;
  return state;
end;
$$;
create or replace function public.tm_my_open_traps() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'state', t.open_state, 'note', t.open_note, 'file', t.schematic_path) order by t.created_at desc), '[]'::jsonb) from public.traps t where t.collection = 'open' and t.created_by = auth.uid();
$$;
create or replace function public.tm_delete_open_trap(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.traps t where t.id = p_id and t.collection = 'open' and (t.created_by = auth.uid() or public.tm_has_role(array['admin','headadmin','owner']));
  if not found then raise exception 'Nie znaleziono trapa.'; end if;
end;
$$;
-- Three different people are enough to take a trap down until somebody looks at it.
create or replace function public.tm_report_open_trap(p_id uuid, p_why text) returns void
language plpgsql security definer set search_path = '' as $$
declare t public.traps;
begin
  if not public.has_trapmaster_access() then raise exception 'Zaloguj się.'; end if;
  select * into t from public.traps x where x.id = p_id and x.collection = 'open' and x.published for update;
  if t.id is null then raise exception 'Nie znaleziono trapa.'; end if;
  if (select count(*) from public.tm_open_reports r where r.user_id = auth.uid() and r.created_at > now() - interval '1 day') >= 10 then raise exception 'Za dużo zgłoszeń naraz. Spróbuj za kilka minut.'; end if;
  insert into public.tm_open_reports (trap_id, user_id, why) values (p_id, auth.uid(), left(trim(coalesce(p_why, '')), 300)) on conflict do nothing;
  if not found then raise exception 'Ten trap jest już przez Ciebie zgłoszony.'; end if;
  if (select count(*) from public.tm_open_reports r where r.trap_id = p_id) >= 3 then
    update public.traps x set published = false, open_state = 'pending', open_flags = array_append(array_remove(x.open_flags, 'reports'), 'reports') where x.id = p_id;
  end if;
  perform public.tm_tell_staff('Zgłoszono trap z otwartej biblioteki', t.title);
end;
$$;

-- Only traps of the site ring the bell for everybody.
create or replace function public.tm_after_trap_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.collection = 'open' then return new; end if;
  insert into public.tm_notifications(user_id, kind, title, body, href)
  select distinct ur.user_id, 'new_trap', 'Dodano nowy trap', new.title, '/update-1' from public.user_roles ur
  where ur.role in ('trapmasters','trapcreator') and ur.user_id <> new.created_by;
  return new;
end;
$$;
create or replace function public.tm_public_traps() returns setof jsonb
language sql stable security definer set search_path = '' as $$
  select (to_jsonb(t) - array['schematic_path','schematic_url','attachments','created_by','updated_by','author_user_id','open_state','open_flags','open_hash','open_note'])
    || jsonb_build_object('has_files', t.schematic_path is not null or t.schematic_url is not null or jsonb_array_length(t.attachments) > 0)
  from public.traps t where t.published and t.collection <> 'backup' order by t.created_at desc limit 700;
$$;
-- The old boards stay about the official library.
do $$
declare d text := pg_get_functiondef('public.tm_rankings()'::regprocedure);
begin
  if position('''open''' in d) = 0 then
    if position('x.collection <> ''backup''' in d) = 0 then raise exception 'tm_rankings changed'; end if;
    execute replace(d, 'x.collection <> ''backup''', 'x.collection not in (''backup'', ''open'')');
  end if;
end;
$$;

create or replace function public.tm_community_rankings() returns jsonb
language sql stable security definer set search_path = '' as $$
with people as (
  select p.user_id, public.tm_public_nick(p.nickname, p.minecraft_nick) as name, p.minecraft_nick::text as mc from public.profiles p where not public.tm_is_banned(p.user_id)
), t as (select x.id, x.created_by as user_id from public.traps x where x.collection = 'open' and x.published
), r as (select t.user_id, v.rating from t join public.trap_reviews v on v.trap_id = t.id
), made as (
  select a.created_by as user_id, a.audience, 'bot' as kind from public.tm_assistants a where a.by_artist and a.created_by is not null
  union all select s.created_by, s.audience, 'style' from public.tm_styles s
), boards(key, user_id, value, n, sort) as (
  select 'o_downloads', t.user_id, count(distinct (d.user_id, d.trap_id, d.downloaded_at::date))::numeric, null::bigint, count(distinct (d.user_id, d.trap_id, d.downloaded_at::date))::numeric from t join public.tm_download_events d on d.trap_id = t.id and d.user_id <> t.user_id group by t.user_id
  union all select 'o_rated', user_id, count(*), null, count(*) from r group by user_id
  union all select 'o_best', user_id, round(avg(rating), 1), count(*), (sum(rating) + 5.5 * 3) / (count(*) + 3) from r group by user_id
  union all select 'o_likes', t.user_id, count(*), null, count(*) from t join public.trap_likes l on l.trap_id = t.id and l.user_id <> t.user_id group by t.user_id
  union all select 'o_traps', user_id, count(*), null, count(*) from t group by user_id
  union all select 'a_sent', g.from_user, count(*), null, count(*) from public.tm_gifts g group by g.from_user
  union all select 'a_worn', g.from_user, count(*), null, count(*) from public.tm_gifts g where g.status = 'accepted' group by g.from_user
  union all select 'a_private', user_id, count(*), null, count(*) from made where audience = 'person' group by user_id
  union all select 'a_published', user_id, count(*), null, count(*) from made where audience <> 'person' group by user_id
  union all select 'a_styles', user_id, count(*), null, count(*) from made where audience <> 'person' and kind = 'style' group by user_id
), ranked as (select b.*, p.name, p.mc, row_number() over (partition by b.key order by b.sort desc, p.name) as place from boards b join people p using (user_id))
select coalesce(jsonb_object_agg(key, list), '{}'::jsonb) from (
  select key, jsonb_agg(jsonb_build_object('name', name, 'mc', mc, 'value', value, 'n', n) order by place) as list from ranked where place <= 10 group by key) q;
$$;

-- What waits for the staff --------------------------------------------------------------------------
create or replace function public.tm_review_queue() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  return coalesce((select jsonb_agg(q.item order by q.at) from (
    select a.created_at as at, jsonb_build_object('kind', 'bot', 'id', a.id, 'rev', a.rev, 'name', a.name, 'by', public.tm_nick_of(a.created_by), 'wanted', a.wanted, 'text', a.description, 'picture', a.picture, 'behaviour', a.behaviour) as item from public.tm_assistants a where a.wanted is not null
    union all select s.created_at, jsonb_build_object('kind', 'style', 'id', s.id, 'rev', s.rev, 'name', s.name, 'by', public.tm_nick_of(s.created_by), 'wanted', s.wanted, 'spec', s.spec) from public.tm_styles s where s.wanted is not null
    union all select t.created_at, jsonb_build_object('kind', 'trap', 'id', t.id, 'rev', 0, 'name', t.title, 'by', public.tm_nick_of(t.created_by), 'text', t.description, 'image', t.image_url, 'video', t.video_url, 'file', t.schematic_path, 'flags', t.open_flags,
      'reports', (select coalesce(jsonb_agg(r.why), '[]'::jsonb) from public.tm_open_reports r where r.trap_id = t.id)) from public.traps t where t.collection = 'open' and (t.open_state = 'pending' or exists (select 1 from public.tm_open_reports r where r.trap_id = t.id))
    -- Who sent a gift is shown to the staff only after the person who got it reports it.
    union all select g.reported_at, jsonb_build_object('kind', 'gift', 'id', g.id, 'rev', 0, 'name', coalesce(a.name, s.name, g.kind), 'by', public.tm_nick_of(g.from_user), 'to', public.tm_nick_of(g.to_user), 'alias', g.alias, 'text', g.message, 'picture', coalesce(g.picture, a.picture), 'why', g.report)
      from public.tm_gifts g left join public.tm_assistants a on a.id = g.bot_id left join public.tm_styles s on s.id = g.style_id where g.reported_at is not null
  ) q), '[]'::jsonb);
end;
$$;
create or replace function public.tm_review_decide(p_kind text, p_id uuid, p_rev integer, p_ok boolean, p_note text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare who uuid; what text; why text := left(trim(coalesce(p_note, '')), 200); good text := 'Administracja zatwierdziła Twoją pracę'; bad text := 'Administracja odrzuciła Twoją pracę'; link text := '/update-1/studio';
begin
  if not public.tm_has_role(array['admin','headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  if p_kind = 'bot' then
    update public.tm_assistants a set audience = case when p_ok and a.wanted <> 'many' then a.wanted else a.audience end, max_people = case when p_ok and a.wanted = 'many' then 25 else a.max_people end, wanted = null, note = case when p_ok then '' else why end
    where a.id = p_id and a.rev = p_rev and a.wanted is not null returning a.created_by, a.name into who, what;
  elsif p_kind = 'style' then
    update public.tm_styles s set audience = case when p_ok then s.wanted else s.audience end, wanted = null, note = case when p_ok then '' else why end
    where s.id = p_id and s.rev = p_rev and s.wanted is not null returning s.created_by, s.name into who, what;
  elsif p_kind = 'trap' then
    update public.traps t set published = p_ok, open_state = case when p_ok then 'approved' else 'rejected' end, open_note = case when p_ok then '' else why end where t.id = p_id and t.collection = 'open' returning t.created_by, t.title into who, what;
    delete from public.tm_open_reports r where r.trap_id = p_id;
    link := '/update-1?c=open';
  elsif p_kind = 'gift' then
    -- "ok" means that the gift was fine; otherwise it is taken away for good.
    if p_ok then update public.tm_gifts g set reported_at = null, report = '' where g.id = p_id and g.reported_at is not null; else delete from public.tm_gifts g where g.id = p_id and g.reported_at is not null; end if;
    if not found then raise exception 'To już sprawdzone albo zmienione. Odśwież listę.'; end if;
    return;
  end if;
  if what is null then raise exception 'To już sprawdzone albo zmienione. Odśwież listę.'; end if;
  if who is not null then perform public.tm_tell(who, 'review_result', case when p_ok then good else bad end, concat_ws(' · ', what, nullif(why, '')), link); end if;
end;
$$;

-- Who may call what -------------------------------------------------------------------------------------
do $$
declare f text;
begin
  foreach f in array array['tm_bad_word(text)','tm_fold(text)','tm_tell(uuid,text,text,text,text)','tm_tell_staff(text,text)','tm_nick_of(uuid)','tm_may_use_bot(uuid)','tm_may_use_style(uuid)','tm_artist_only()','tm_after_trap_insert()'] loop
    execute 'revoke all on function public.' || f || ' from public, anon, authenticated';
  end loop;
  foreach f in array array['tm_grant_role(uuid,text)','tm_set_break(text,text)','tm_text_ok(text)','tm_studio_bots()','tm_save_bot(uuid,text,text,text,jsonb,jsonb,text)','tm_save_bot_media(uuid,text,text)','tm_delete_bot(uuid)','tm_save_style(uuid,text,jsonb,text)','tm_delete_style(uuid)',
    'tm_send_gift(text,text,uuid,text,text,boolean,text)','tm_my_gifts()','tm_sent_gifts()','tm_answer_gift(uuid,boolean)','tm_report_gift(uuid,text)','tm_my_prefs(boolean,boolean)','tm_open_now()','tm_open_upload_ok()','tm_add_open_trap(jsonb)','tm_my_open_traps()','tm_delete_open_trap(uuid)','tm_report_open_trap(uuid,text)','tm_review_queue()','tm_review_decide(text,uuid,integer,boolean,text)'] loop
    execute 'revoke all on function public.' || f || ' from public, anon';
    execute 'grant execute on function public.' || f || ' to authenticated';
  end loop;
  foreach f in array array['tm_launch_state()','tm_my_assistants()','tm_bot_media(uuid)','tm_my_styles()','tm_style(uuid)','tm_account_stats(text)','tm_community_rankings()','tm_public_traps()'] loop
    execute 'revoke all on function public.' || f || ' from public';
    execute 'grant execute on function public.' || f || ' to anon, authenticated';
  end loop;
end;
$$;
notify pgrst, 'reload schema';
commit;
