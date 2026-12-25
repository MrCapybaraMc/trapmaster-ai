-- Owner-editable interface texts. Apply to the Beta Supabase project first.
begin;

create table if not exists public.site_texts (
  path text not null check (char_length(path) <= 200),
  lang text not null check (char_length(lang) <= 5),
  original text not null check (char_length(original) <= 600),
  replacement text not null check (char_length(replacement) between 1 and 2000),
  updated_at timestamptz not null default now(),
  primary key (path, lang, original)
);
alter table public.site_texts enable row level security;

revoke all on public.site_texts from anon, authenticated;
grant select on public.site_texts to anon, authenticated;
grant insert, update, delete on public.site_texts to authenticated;

drop policy if exists "Site texts are public" on public.site_texts;
create policy "Site texts are public" on public.site_texts for select to anon, authenticated using (true);
drop policy if exists "Owner manages site texts" on public.site_texts;
create policy "Owner manages site texts" on public.site_texts for all to authenticated
using (public.tm_has_role(array['owner'])) with check (public.tm_has_role(array['owner']));

commit;
