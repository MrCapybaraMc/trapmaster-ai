-- TrapMasters: free trap posts, TrapCreator profiles, ranks by e-mail/nick,
-- creator chat notifications, private schematics and account customisation.
-- Apply to the Beta Supabase project first. Not run automatically.
begin;

-- Account customisation -----------------------------------------------------
alter table public.profiles
  add column if not exists bio text not null default '' check (char_length(bio) <= 500),
  add column if not exists minecraft_nick text check (minecraft_nick is null or minecraft_nick ~ '^[A-Za-z0-9_]{3,16}$'),
  add column if not exists accent text not null default 'red' check (accent in ('red','crimson','ember','bone')),
  add column if not exists banner text not null default 'dripstone' check (banner in ('dripstone','lava','obsidian')),
  add column if not exists favorite_armor text not null default '' check (char_length(favorite_armor) <= 60);
grant update (bio, minecraft_nick, accent, banner, favorite_armor) on public.profiles to authenticated;

-- Trap posts ----------------------------------------------------------------
alter table public.traps
  add column if not exists author_name text not null default '' check (char_length(author_name) <= 60),
  add column if not exists author_user_id uuid references auth.users(id) on delete set null,
  add column if not exists dynamic_description boolean not null default false,
  add column if not exists variants jsonb not null default '[]'::jsonb check (jsonb_typeof(variants) = 'array'),
  add column if not exists puller_fit text not null default 'any' check (puller_fit in ('any','yes','no')),
  add column if not exists totems_fit text not null default 'any' check (totems_fit in ('any','yes','no')),
  add column if not exists feather_fit text not null default 'any' check (feather_fit in ('any','yes','no')),
  add column if not exists schematic_path text;

-- Older rows only had booleans, where false meant "without".
update public.traps set
  puller_fit = case when puller then 'yes' else 'no' end,
  totems_fit = case when totems then 'yes' else 'no' end,
  feather_fit = case when feather_falling then 'yes' else 'no' end
where puller_fit = 'any' and totems_fit = 'any' and feather_fit = 'any'
  and created_at < timestamptz '2026-12-25';

-- Storage: recordings are public, schematics are private (login required).
insert into storage.buckets (id, name, public, file_size_limit)
values ('trap-videos', 'trap-videos', true, 52428800),
       ('trap-schematics', 'trap-schematics', false, 5242880)
on conflict (id) do nothing;

drop policy if exists "TM staff upload trap files" on storage.objects;
create policy "TM staff upload trap files" on storage.objects for insert to authenticated
with check (
  bucket_id in ('trap-videos','trap-schematics')
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.tm_has_role(array['trapcreator','admin','headadmin','owner'])
);
drop policy if exists "TM accounts read schematics" on storage.objects;
create policy "TM accounts read schematics" on storage.objects for select to authenticated
using (bucket_id = 'trap-schematics');
drop policy if exists "TM uploaders delete own trap files" on storage.objects;
create policy "TM uploaders delete own trap files" on storage.objects for delete to authenticated
using (
  bucket_id in ('trap-videos','trap-schematics')
  and ((storage.foldername(name))[1] = (select auth.uid())::text or public.tm_has_role(array['admin','headadmin','owner']))
);

-- TrapCreators --------------------------------------------------------------
-- Only current TrapCreators are listed.
create or replace function public.tm_creator_directory()
returns table(id uuid,user_id uuid,account_nick text,minecraft_username text,bio text,socials jsonb,avatar_url text,created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select c.id, c.user_id, p.nickname::text, c.minecraft_username, c.bio, c.socials,
         coalesce(c.avatar_url, p.avatar_url), c.created_at
  from public.creator_profiles c
  left join public.profiles p on p.user_id = c.user_id
  where exists (select 1 from public.user_roles r where r.user_id = c.user_id and r.role = 'trapcreator')
  order by c.created_at;
$$;
revoke all on function public.tm_creator_directory() from public;
grant execute on function public.tm_creator_directory() to anon, authenticated;

-- A TrapCreator adds or edits their own card.
create or replace function public.tm_save_my_creator_profile(p_minecraft_username text, p_bio text, p_socials jsonb)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if not public.tm_has_role(array['trapcreator','owner']) then raise exception 'Tylko TrapCreator może dodać swój profil.'; end if;
  if char_length(coalesce(p_bio,'')) > 500 then raise exception 'Opis może mieć maksymalnie 500 znaków.'; end if;
  -- The owner becomes a listed creator by saving their own card.
  if public.tm_has_role(array['owner']) then
    insert into public.user_roles(user_id, role, granted_by) values (auth.uid(), 'trapcreator', auth.uid()) on conflict do nothing;
  end if;
  insert into public.creator_profiles(user_id, minecraft_username, bio, socials)
  values (auth.uid(), nullif(trim(p_minecraft_username),''), coalesce(p_bio,''), coalesce(p_socials,'{}'::jsonb))
  on conflict (user_id) do update
    set minecraft_username = excluded.minecraft_username, bio = excluded.bio,
        socials = excluded.socials, updated_at = now();
end;
$$;
revoke all on function public.tm_save_my_creator_profile(text,text,jsonb) from public, anon;
grant execute on function public.tm_save_my_creator_profile(text,text,jsonb) to authenticated;

-- Ranks by e-mail or nick ---------------------------------------------------
-- Nicknames are chosen by users and may repeat, so the Owner previews the
-- account first and an ambiguous nick is refused.
create or replace function public.tm_find_accounts(p_identifier text)
returns table(user_id uuid, nickname text, email text, created_at timestamptz, roles text[])
language plpgsql stable security definer set search_path = ''
as $$
declare v text := lower(trim(coalesce(p_identifier,'')));
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  if v = '' then raise exception 'Podaj e-mail lub nick konta.'; end if;
  return query
    select u.id, p.nickname::text, u.email::text, u.created_at,
      coalesce((select array_agg(r.role order by r.role) from public.user_roles r where r.user_id = u.id), '{}')
    from auth.users u
    left join public.profiles p on p.user_id = u.id
    where lower(u.email) = v or lower(trim(p.nickname)) = v
    order by u.created_at
    limit 10;
end;
$$;
revoke all on function public.tm_find_accounts(text) from public, anon;
grant execute on function public.tm_find_accounts(text) to authenticated;

create or replace function public.tm_grant_role_by_identifier(p_identifier text, p_role text)
returns boolean language plpgsql security definer set search_path = ''
as $$
declare target uuid; matches integer; v text := lower(trim(coalesce(p_identifier,'')));
begin
  if not public.tm_has_role(array['owner','headadmin']) then raise exception 'Brak uprawnień.'; end if;
  if v = '' then raise exception 'Podaj e-mail lub nick konta.'; end if;
  if position('@' in v) > 1 then
    select count(*), (array_agg(id))[1] into matches, target from auth.users where lower(email) = v;
  else
    select count(*), (array_agg(user_id))[1] into matches, target from public.profiles where lower(trim(nickname)) = v;
  end if;
  if matches = 0 then raise exception 'Nie znaleziono konta.'; end if;
  if matches > 1 then raise exception 'Kilka kont ma ten nick. Podaj e-mail.'; end if;
  perform public.tm_grant_role(target, p_role);
  return true;
end;
$$;
revoke all on function public.tm_grant_role_by_identifier(text,text) from public, anon;
grant execute on function public.tm_grant_role_by_identifier(text,text) to authenticated;

-- Creator chat --------------------------------------------------------------
-- Return the newest messages (the previous version returned the oldest ones).
create or replace function public.tm_creator_chat_history(p_limit integer default 100)
returns table(id bigint,user_id uuid,account_nick text,body text,created_at timestamptz)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not public.tm_has_role(array['trapcreator','owner']) then raise exception 'Czat jest dostępny tylko dla TrapCreatorów.'; end if;
  return query
    select * from (
      select m.id, m.user_id, p.nickname::text, m.body, m.created_at
      from public.creator_chat_messages m
      left join public.profiles p on p.user_id = m.user_id
      order by m.id desc
      limit greatest(1, least(coalesce(p_limit,100), 200))
    ) newest
    order by 1;
end;
$$;
revoke all on function public.tm_creator_chat_history(integer) from public, anon;
grant execute on function public.tm_creator_chat_history(integer) to authenticated;

-- One unread chat notification per person, including the Owner.
create or replace function public.tm_after_chat_message()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.tm_notifications(user_id, kind, title, body, href)
  select distinct r.user_id, 'creator_chat', 'Nowa wiadomość na czacie TrapCreatorów',
         left(new.body, 120), '/update-1/chat'
  from public.user_roles r
  where r.role in ('trapcreator','owner') and r.user_id <> new.user_id
    and not exists (
      select 1 from public.tm_notifications n
      where n.user_id = r.user_id and n.kind = 'creator_chat' and n.read_at is null
    );
  return new;
end;
$$;
revoke all on function public.tm_after_chat_message() from public, anon, authenticated;

commit;
