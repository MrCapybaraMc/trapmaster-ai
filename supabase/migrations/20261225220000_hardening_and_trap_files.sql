-- TrapMasters: extra files on trap posts, public trap list and hardening.
-- Apply to the Beta Supabase project first. Not run automatically.
begin;

-- Extra files on a trap post ------------------------------------------------
-- [{ "path": "<user id>/<uuid>-name.zip", "name": "name.zip", "size": 123 }]
alter table public.traps
  add column if not exists attachments jsonb not null default '[]'::jsonb;
alter table public.traps drop constraint if exists traps_attachments_shape;
alter table public.traps add constraint traps_attachments_shape
  check (jsonb_typeof(attachments) = 'array' and jsonb_array_length(attachments) <= 10);

-- Private bucket: only signed-in accounts can download.
insert into storage.buckets (id, name, public, file_size_limit)
values ('trap-files', 'trap-files', false, 20971520)
on conflict (id) do nothing;

drop policy if exists "TM staff upload extra files" on storage.objects;
create policy "TM staff upload extra files" on storage.objects for insert to authenticated
with check (
  bucket_id = 'trap-files'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and public.tm_has_role(array['trapcreator','admin','headadmin','owner'])
);
drop policy if exists "TM accounts read extra files" on storage.objects;
create policy "TM accounts read extra files" on storage.objects for select to authenticated
using (bucket_id = 'trap-files');
drop policy if exists "TM uploaders delete extra files" on storage.objects;
create policy "TM uploaders delete extra files" on storage.objects for delete to authenticated
using (
  bucket_id = 'trap-files'
  and ((storage.foldername(name))[1] = (select auth.uid())::text or public.tm_has_role(array['admin','headadmin','owner']))
);

-- The public recordings bucket accepts video only.
update storage.buckets set allowed_mime_types = array['video/mp4','video/webm'] where id = 'trap-videos';

-- Browsing without an account: no file paths, no links, no backups. ---------
create or replace function public.tm_public_traps()
returns setof jsonb language sql stable security definer set search_path = ''
as $$
  select (to_jsonb(t) - array['schematic_path','schematic_url','attachments','created_by','updated_by','author_user_id'])
    || jsonb_build_object('has_files',
         t.schematic_path is not null or t.schematic_url is not null or jsonb_array_length(t.attachments) > 0)
  from public.traps t
  where t.published and t.collection <> 'backup'
  order by t.created_at desc
  limit 500;
$$;
revoke all on function public.tm_public_traps() from public;
grant execute on function public.tm_public_traps() to anon, authenticated;

-- Hardening -----------------------------------------------------------------
-- TRUNCATE ignores row level security, so API roles must not hold it.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
-- Site reviews are written by signed-in accounts only.
revoke insert, update, delete on public.tm_site_reviews from anon;

alter table public.profiles drop constraint if exists profiles_avatar_url_safe;
alter table public.profiles add constraint profiles_avatar_url_safe
  check (avatar_url is null or avatar_url ~ '^(https://|/[^/])') not valid;

-- Creator chat: at most one message per second per account.
create or replace function public.tm_limit_chat_rate()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select 1 from public.creator_chat_messages m
    where m.user_id = new.user_id and m.created_at > now() - interval '1 second'
  ) then
    raise exception 'Za szybko. Poczekaj chwilę.';
  end if;
  new.created_at := now();
  return new;
end;
$$;
revoke all on function public.tm_limit_chat_rate() from public, anon, authenticated;
drop trigger if exists tm_limit_chat_rate on public.creator_chat_messages;
create trigger tm_limit_chat_rate before insert on public.creator_chat_messages
for each row execute function public.tm_limit_chat_rate();

commit;
