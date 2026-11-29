alter table public.recruitment_applications
  add column if not exists discord_username text;

alter table public.recruitment_applications
  drop constraint if exists recruitment_applications_discord_username_length_check;

alter table public.recruitment_applications
  add constraint recruitment_applications_discord_username_length_check
  check (discord_username is null or char_length(btrim(discord_username)) between 2 and 80);

comment on column public.recruitment_applications.discord_username
  is 'Discord username supplied with the recruitment application';
