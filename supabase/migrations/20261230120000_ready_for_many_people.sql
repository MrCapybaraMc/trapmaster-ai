-- Ready for many people at once: indexes, limits on every text, a cap on counted
-- visits and an account that its owner can delete.

create index if not exists tm_notifications_user_time on public.tm_notifications (user_id, created_at desc);
create index if not exists tm_download_events_user_time on public.tm_download_events (user_id, downloaded_at desc);
create index if not exists forum_posts_time on public.forum_posts (created_at desc);

-- Columns that point to another table and are searched by it, but had no index.
do $$
declare r record;
begin
  for r in
    select c.conrelid::regclass::text as t, a.attname as col from pg_constraint c join pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.connamespace = 'public'::regnamespace and array_length(c.conkey, 1) = 1
      and c.conrelid::regclass::text in ('tm_download_events','trap_favorites','trap_reviews','traps','forum_posts','support_tickets','trap_bug_reports','site_proposals','trap_proposals','recruitment_applications','collaboration_applications','tm_admin_replies','creator_chat_messages','tm_opinions','tm_styles','tm_style_access','tm_assistants','tm_creator_reviews','tm_open_reports','tm_page_views','tm_trap_searches','trap_views','tm_tracked_link_hits','tm_gifts')
      and not exists (select 1 from pg_index i where i.indrelid = c.conrelid and i.indkey[0] = c.conkey[1])
  loop
    execute format('create index if not exists %I on public.%I (%I)', left('fk_' || r.t || '_' || r.col, 63), r.t, r.col);
  end loop;
end;
$$;

-- The forms had limits, the database did not. Old rows are left as they are.
do $$
declare r record;
begin
  for r in select * from (values
    ('creator_profiles','bio',2000), ('creator_profiles','minecraft_username',32), ('creator_profiles','socials',4000),
    ('collaboration_applications','applicant_type',200), ('collaboration_applications','audience_size',200), ('collaboration_applications','contact_email',320), ('collaboration_applications','extra_info',4000), ('collaboration_applications','platforms',2000), ('collaboration_applications','reason',4000),
    ('site_proposals','title',300), ('site_proposals','description',5000), ('support_tickets','page_url',1000), ('support_tickets','related_order',200),
    ('trap_bug_reports','details',4000), ('trap_proposals','description',5000), ('trap_proposals','youtube_url',1000), ('tm_youtube_reward_submissions','proof_url',1000),
    ('tm_notifications','title',500), ('tm_notifications','body',5000), ('tm_notifications','href',1000), ('tm_notifications','kind',100),
    ('traps','description',10000), ('traps','instructions',10000), ('traps','summary',1000), ('traps','video_url',1000), ('traps','extra_video_url',1000), ('traps','schematic_url',1000), ('traps','schematic_path',500), ('traps','trap_type',100),
    ('traps','armor_types',2000), ('traps','biomes',4000), ('traps','terrains',4000), ('traps','places',4000), ('traps','servers',4000)
  ) as v(t, col, n)
  loop
    if not exists (select 1 from pg_constraint where conname = left('len_' || r.t || '_' || r.col, 63)) then
      execute format('alter table public.%I add constraint %I check (length(%I::text) <= %s) not valid', r.t, left('len_' || r.t || '_' || r.col, 63), r.col, r.n);
    end if;
  end loop;
end;
$$;

-- Counted visits cannot fill the database: at most 1500 a minute are written down.
create or replace function public.tm_track_view(p_session text, p_path text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_session is null or p_session !~ '^[0-9a-f-]{36}$' or p_path is null or p_path !~ '^/[A-Za-z0-9/_-]{0,120}$' then return; end if;
  if exists (select 1 from public.tm_page_views v where v.session_key = p_session and v.viewed_at > now() - interval '1 second') then return; end if;
  if (select count(*) from (select 1 from public.tm_page_views v where v.viewed_at > now() - interval '1 minute' limit 1500) q) >= 1500 then return; end if;
  insert into public.tm_page_views(user_id, session_key, page_path) values (auth.uid(), p_session, p_path);
end;
$$;

-- An ordinary account and everything that belongs to it. People with a rank ask in
-- a ticket, because their traps, bots and decisions are used by others.
create or replace function public.tm_delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); r record;
begin
  if me is null then raise exception 'Zaloguj się.'; end if;
  if public.tm_is_banned(me) then raise exception 'Zablokowanego konta nie można usunąć. Otwórz ticket na Discordzie.'; end if;
  if exists (select 1 from public.user_roles u where u.user_id = me and u.role in ('owner','headadmin','admin','trapcreator','artist'))
     or exists (select 1 from public.admin_users a where a.user_id = me)
     or exists (select 1 from public.traps t where t.created_by = me and t.collection <> 'open') then
    raise exception 'Konto z rangą usuwa administracja. Otwórz ticket na Discordzie.';
  end if;
  delete from public.traps t where t.created_by = me;
  delete from public.daily_point_transfers d where d.sender_id = me or d.recipient_id = me;
  delete from public.tm_supercombo_redemptions s where s.user_id = me;
  -- Row by row before the account itself, so that the journal still knows whose they
  -- were. The journal of this person disappears together with the account.
  for r in
    select c.conrelid::regclass::text as t, a.attname as col from pg_catalog.pg_constraint c join pg_catalog.pg_attribute a on a.attrelid = c.conrelid and a.attnum = c.conkey[1]
    where c.contype = 'f' and c.confrelid = 'auth.users'::regclass and c.connamespace = 'public'::regnamespace and c.confdeltype = 'c' and c.conrelid <> 'public.tm_action_log'::regclass
  loop
    execute format('delete from %s where %I = $1', r.t, r.col) using me;
  end loop;
  delete from auth.users u where u.id = me;
exception when foreign_key_violation then
  raise exception 'Tego konta nie da się usunąć automatycznie. Otwórz ticket na Discordzie.';
end;
$$;
revoke all on function public.tm_delete_my_account() from public, anon;
grant execute on function public.tm_delete_my_account() to authenticated;
