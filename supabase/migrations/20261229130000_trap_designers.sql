-- Trap Designers: people who did not build for this site, but whose traps are on it.
-- They have no account here. HeadAdmins and the Owner write their cards.
begin;

create table if not exists public.tm_designers (
  id uuid primary key default gen_random_uuid(),
  minecraft_username text not null check (minecraft_username ~ '^[A-Za-z0-9_]{3,16}$'),
  bio text not null default '' check (length(bio) <= 500),
  socials jsonb not null default '{}'::jsonb check (jsonb_typeof(socials) = 'object' and length(socials::text) <= 2500),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);
create unique index if not exists tm_designers_nick on public.tm_designers (lower(minecraft_username));
alter table public.tm_designers enable row level security;
revoke all on public.tm_designers from anon, authenticated;
alter table public.traps add column if not exists designer_id uuid references public.tm_designers (id) on delete set null;
create index if not exists traps_designer on public.traps (designer_id) where designer_id is not null;

create or replace function public.tm_designer_directory() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'mc', d.minecraft_username, 'bio', d.bio, 'socials', d.socials,
    'traps', (select count(*) from public.traps t where t.designer_id = d.id and t.published and t.collection <> 'backup')) order by lower(d.minecraft_username)), '[]'::jsonb)
  from public.tm_designers d;
$$;

create or replace function public.tm_save_designer(p_id uuid, p_mc text, p_bio text, p_socials jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid; nick text := trim(coalesce(p_mc, '')); about text := trim(coalesce(p_bio, '')); clean jsonb := '{}'; k text; val text;
begin
  if not public.tm_has_role(array['headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  if nick !~ '^[A-Za-z0-9_]{3,16}$' then raise exception 'Wpisz poprawny nick Minecraft.'; end if;
  if length(about) > 500 then raise exception 'Opis może mieć najwyżej 500 znaków.'; end if;
  if public.tm_bad_word(concat_ws(' . ', nick, about)) is not null then raise exception 'Filtr znalazł niedozwolone słowa. Popraw tekst.'; end if;
  if exists (select 1 from public.tm_designers d where lower(d.minecraft_username) = lower(nick) and d.id is distinct from p_id) then raise exception 'Ten Trap Designer jest już na liście.'; end if;
  foreach k in array array['discord','youtube','tiktok','twitch','instagram','x','kick','github','website'] loop
    val := trim(coalesce(p_socials ->> k, ''));
    continue when val = '';
    if k = 'discord' then
      if length(val) > 60 then raise exception 'Nick Discord jest za długi.'; end if;
    elsif length(val) > 200 or val !~ '^https://[^[:space:]<>"]+$' then raise exception 'Link musi zaczynać się od https://'; end if;
    clean := clean || jsonb_build_object(k, val);
  end loop;
  if p_id is null then
    insert into public.tm_designers (minecraft_username, bio, socials, created_by) values (nick, about, clean, auth.uid()) returning id into v;
  else
    update public.tm_designers d set minecraft_username = nick, bio = about, socials = clean where d.id = p_id returning d.id into v;
    if v is null then raise exception 'Nie znaleziono osoby.'; end if;
    update public.traps t set author_name = nick where t.designer_id = v and t.author_name <> nick;
  end if;
  return v;
end;
$$;

-- The card goes away; the traps stay with the name written on them.
create or replace function public.tm_delete_designer(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.tm_has_role(array['headadmin','owner']) then raise exception 'Brak uprawnień.'; end if;
  delete from public.tm_designers d where d.id = p_id;
  if not found then raise exception 'Nie znaleziono osoby.'; end if;
end;
$$;

-- The first cards, asked for by the Owner. Channels checked on 27 December 2026.
insert into public.tm_designers (minecraft_username, bio, socials) values
  ('JudeLow', 'Znany traper z YouTube i TikToka. Wymyśla sprytne trapy i łapie na nie innych graczy.', '{"tiktok":"https://www.tiktok.com/@judelosasso","youtube":"https://www.youtube.com/@JudeLoSasso"}'),
  ('ShadowMCT', 'Na YouTube znany jako Shadow. Projektuje i testuje trapy z redstone.', '{"youtube":"https://www.youtube.com/@ShadowMCT"}'),
  ('MrPolishSanta', 'Robi poradniki do trapów, głównie na serwer DonutSMP.', '{"tiktok":"https://www.tiktok.com/@realmrpolishsanta","youtube":"https://www.youtube.com/@MrPolishSanta"}'),
  ('DoomedCow', 'Traper z YouTube, znany między innymi ze Strength SMP.', '{"youtube":"https://www.youtube.com/@DoomedCow"}')
on conflict do nothing;

revoke all on function public.tm_designer_directory(), public.tm_save_designer(uuid,text,text,jsonb), public.tm_delete_designer(uuid) from public, anon;
grant execute on function public.tm_designer_directory() to anon, authenticated;
grant execute on function public.tm_save_designer(uuid,text,text,jsonb), public.tm_delete_designer(uuid) to authenticated;
notify pgrst, 'reload schema';
commit;
