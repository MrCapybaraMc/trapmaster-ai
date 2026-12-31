-- The Owner's own card on the Trap Designers list, asked for by the Owner.
insert into public.tm_designers (minecraft_username, bio, socials) values
  ('MrCapybaraMc', 'Twórca CapybarasSMP. Na YouTube znany jako MrCapybara. Robi trapy z TNT, railguny i inne maszyny z redstone, a potem łapie na nie graczy.',
   '{"youtube":"https://www.youtube.com/@MrCapybara-s","tiktok":"https://www.tiktok.com/@mrcapybaras_"}')
on conflict do nothing;
