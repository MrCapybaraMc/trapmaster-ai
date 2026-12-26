-- Notifications about new opinions and the Owner's launch switch for the site.
-- Apply to the Beta Supabase project first. Safe to run again.
begin;

-- Who wants to hear about opinions. Without a row: staff yes, Trap Creators no.
create table if not exists public.tm_review_alert_prefs (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null
);
alter table public.tm_review_alert_prefs enable row level security;
revoke all on public.tm_review_alert_prefs from anon, authenticated;

create or replace function public.tm_wants_review_alerts(p_user uuid)
returns boolean language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select a.enabled from public.tm_review_alert_prefs a where a.user_id = p_user),
    exists (select 1 from public.user_roles r where r.user_id = p_user and r.role in ('admin','headadmin','owner')));
$$;
revoke all on function public.tm_wants_review_alerts(uuid) from public, anon, authenticated;

-- Reads the caller's switch, or sets it when a value is given.
create or replace function public.tm_review_alerts(p_on boolean default null)
returns boolean language plpgsql security definer set search_path = ''
as $$
begin
  if not public.tm_has_role(array['trapcreator','admin','headadmin','owner']) then return false; end if;
  if p_on is not null then
    insert into public.tm_review_alert_prefs(user_id, enabled) values (auth.uid(), p_on)
    on conflict (user_id) do update set enabled = excluded.enabled;
  end if;
  return public.tm_wants_review_alerts(auth.uid());
end;
$$;
revoke all on function public.tm_review_alerts(boolean) from public, anon;
grant execute on function public.tm_review_alerts(boolean) to authenticated;

create or replace function public.tm_after_review()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare r jsonb := to_jsonb(new); target uuid; about text := ''; who text; msg text; general text; personal text; link text;
begin
  select public.tm_public_nick(p.nickname, p.minecraft_nick) into who from public.profiles p where p.user_id = new.user_id;
  if tg_table_name = 'trap_reviews' then
    select coalesce(t.author_user_id, t.created_by), t.title into target, about from public.traps t where t.id = (r->>'trap_id')::uuid;
    general := 'Nowa opinia o trapie'; personal := 'Nowa opinia o Twoim trapie'; link := '/update-1';
  elsif tg_table_name = 'tm_creator_reviews' then
    target := (r->>'creator_user_id')::uuid;
    select public.tm_public_nick(p.nickname, p.minecraft_nick) into about from public.profiles p where p.user_id = target;
    general := 'Nowa opinia o Trap Creatorze'; personal := 'Nowa opinia o Tobie'; link := '/update-1/creators';
  else
    general := 'Nowa opinia o stronie'; link := '/update-1/opinions';
  end if;
  msg := left(concat_ws(' · ', coalesce(who, 'Gracz'), (r->>'rating') || '/10', nullif(about, ''), nullif(left(r->>'body', 140), '')), 300);
  insert into public.tm_notifications(user_id, kind, title, body, href)
  select u.user_id, 'review', case when u.user_id = target then personal else general end, msg, link
  from (
    select ur.user_id from public.user_roles ur where ur.role in ('admin','headadmin','owner')
    union
    select ur.user_id from public.user_roles ur where ur.role = 'trapcreator' and ur.user_id = target
  ) u
  where u.user_id <> new.user_id
    and public.tm_wants_review_alerts(u.user_id)
    -- Deleting and adding the same opinion again does not ring twice.
    and not exists (select 1 from public.tm_notifications n where n.user_id = u.user_id and n.kind = 'review' and n.body = msg and n.created_at > now() - interval '1 day');
  return new;
exception when others then
  -- A notification must never stop somebody from leaving an opinion.
  return new;
end;
$$;
revoke all on function public.tm_after_review() from public, anon, authenticated;
create or replace trigger tm_review_notify after insert on public.tm_site_reviews for each row execute function public.tm_after_review();
create or replace trigger tm_review_notify after insert on public.trap_reviews for each row execute function public.tm_after_review();
create or replace trigger tm_review_notify after insert on public.tm_creator_reviews for each row execute function public.tm_after_review();
create or replace trigger tm_review_notify after insert on public.tm_opinions for each row execute function public.tm_after_review();

-- Launch ----------------------------------------------------------------------
-- One row. The site is open unless the Owner closes it.
create table if not exists public.tm_launch (
  id boolean primary key default true check (id),
  closed boolean not null default false,
  opens_at timestamptz
);
alter table public.tm_launch enable row level security;
revoke all on public.tm_launch from anon, authenticated;
insert into public.tm_launch(id) values (true) on conflict do nothing;

create or replace function public.tm_launch_state()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select coalesce((select jsonb_build_object('open', not l.closed or coalesce(l.opens_at <= now(), false), 'opens_at', l.opens_at, 'now', now()) from public.tm_launch l),
                  jsonb_build_object('open', true, 'opens_at', null, 'now', now()));
$$;
revoke all on function public.tm_launch_state() from public;
grant execute on function public.tm_launch_state() to anon, authenticated;

create or replace function public.tm_set_launch(p_closed boolean, p_opens_at timestamptz default null)
returns jsonb language plpgsql security definer set search_path = ''
as $$
begin
  if not public.tm_has_role(array['owner']) then raise exception 'Brak uprawnień.'; end if;
  if p_closed and p_opens_at is not null and p_opens_at <= now() then raise exception 'Wybierz datę w przyszłości.'; end if;
  update public.tm_launch set closed = coalesce(p_closed, false), opens_at = case when p_closed then p_opens_at end where id;
  return public.tm_launch_state();
end;
$$;
revoke all on function public.tm_set_launch(boolean,timestamptz) from public, anon;
grant execute on function public.tm_set_launch(boolean,timestamptz) to authenticated;

commit;
