-- "Added by": the account that added a trap, shown next to its author or Trap Designer.
-- The name is always written by the database, so nobody can sign with a foreign nick.
begin;
alter table public.traps add column if not exists show_uploader boolean not null default false;
alter table public.traps add column if not exists uploader_name text;

create or replace function public.tm_sign_uploader() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  -- Only the person who added the trap decides about showing the nick.
  if tg_op = 'UPDATE' and auth.uid() is distinct from old.created_by then new.show_uploader := old.show_uploader; end if;
  new.uploader_name := case when new.show_uploader and new.created_by is not null then left(public.tm_nick_of(new.created_by), 60) end;
  return new;
end;
$$;
drop trigger if exists tm_sign_uploader on public.traps;
create trigger tm_sign_uploader before insert or update on public.traps for each row execute function public.tm_sign_uploader();

-- A changed nick changes on the traps too.
create or replace function public.tm_resign_uploads() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.traps t set uploader_name = null where t.created_by = new.user_id and t.show_uploader;
  return null;
end;
$$;
drop trigger if exists tm_resign_uploads on public.profiles;
create trigger tm_resign_uploads after update of nickname, minecraft_nick on public.profiles for each row
when (old.nickname is distinct from new.nickname or old.minecraft_nick is distinct from new.minecraft_nick) execute function public.tm_resign_uploads();
revoke all on function public.tm_sign_uploader(), public.tm_resign_uploads() from public, anon, authenticated;
notify pgrst, 'reload schema';
commit;
