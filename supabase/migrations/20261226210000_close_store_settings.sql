-- Beta only. The old shop is gone and the site no longer reads its settings, but
-- anyone could still see them, together with the id of the person who changed them.
drop policy if exists "Public reads store settings" on public.tm_store_settings;
revoke all on public.tm_store_settings from anon, authenticated;
