-- The Owner's /r/ links are opened by people without an account. The function only
-- returns the address of an existing link and counts the visit.
grant execute on function public.tm_resolve_tracked_link(text) to anon;

-- Visits are counted by track_site_visit, so nobody writes to the table directly.
drop policy if exists "Public can track visits" on public.site_visits;
