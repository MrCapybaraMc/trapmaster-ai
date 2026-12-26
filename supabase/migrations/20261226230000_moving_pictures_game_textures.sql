-- Assistants may have a moving picture (GIF or a short film, up to about 2 MB).
alter table public.tm_assistants drop constraint if exists tm_assistants_picture_check;
alter table public.tm_assistants add constraint tm_assistants_picture_check
  check (picture is null or (length(picture) <= 2800000 and picture ~ '^data:(image/(webp|png|jpeg|gif)|video/(mp4|webm));base64,[A-Za-z0-9+/=]+$'));

-- Armour and totem pictures the Owner loads from their own copy of the game.
create table if not exists public.tm_game_textures (
  key text primary key check (key in ('diamond', 'diamond_legs', 'netherite', 'netherite_legs', 'totem')),
  data text not null check (length(data) <= 400000 and data ~ '^data:image/png;base64,[A-Za-z0-9+/=]+$')
);
alter table public.tm_game_textures enable row level security;
revoke all on public.tm_game_textures from anon, authenticated;
grant select on public.tm_game_textures to anon, authenticated;
grant insert, update, delete on public.tm_game_textures to authenticated;
drop policy if exists "Everyone sees game textures" on public.tm_game_textures;
drop policy if exists "Owner adds game textures" on public.tm_game_textures;
drop policy if exists "Owner changes game textures" on public.tm_game_textures;
drop policy if exists "Owner removes game textures" on public.tm_game_textures;
create policy "Everyone sees game textures" on public.tm_game_textures for select to anon, authenticated using (true);
create policy "Owner adds game textures" on public.tm_game_textures for insert to authenticated with check ((select public.tm_has_role(array['owner'])));
create policy "Owner changes game textures" on public.tm_game_textures for update to authenticated using ((select public.tm_has_role(array['owner']))) with check ((select public.tm_has_role(array['owner'])));
create policy "Owner removes game textures" on public.tm_game_textures for delete to authenticated using ((select public.tm_has_role(array['owner'])));
