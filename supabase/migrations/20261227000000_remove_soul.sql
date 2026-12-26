-- The character is gone from the site. A picture somebody uploaded would stay.
delete from public.tm_assistants where builtin = 'soul' and picture is null;
