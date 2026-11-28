begin;

-- Enforce the canonical maximum level for every enchant in owned inventory.
alter table public.tm_user_enchants
  drop constraint if exists tm_user_enchants_level_cap_check;
alter table public.tm_user_enchants
  add constraint tm_user_enchants_level_cap_check check (
    (enchant_code = 'discount' and level between 1 and 5)
    or (enchant_code in ('duration','enchanter','weakness','daily','lucky') and level between 1 and 6)
    or (enchant_code in ('premium','curiosity') and level between 1 and 3)
    or (enchant_code in ('trapmaster','capybara') and level = 0)
  );

-- Enforce the same limits on both offered and requested enchantments.
alter table public.tm_enchant_trade_offers
  drop constraint if exists tm_enchant_trade_offers_level_cap_check;
alter table public.tm_enchant_trade_offers
  add constraint tm_enchant_trade_offers_level_cap_check check (
    (enchant_code = 'discount' and enchant_level between 1 and 5)
    or (enchant_code in ('duration','enchanter','weakness','daily','lucky') and enchant_level between 1 and 6)
    or (enchant_code in ('premium','curiosity') and enchant_level between 1 and 3)
    or (enchant_code in ('trapmaster','capybara') and enchant_level = 0)
  );

alter table public.tm_enchant_trade_offers
  drop constraint if exists tm_enchant_trade_offers_requested_level_cap_check;
alter table public.tm_enchant_trade_offers
  add constraint tm_enchant_trade_offers_requested_level_cap_check check (
    (requested_enchant_code is null and requested_enchant_level is null)
    or (requested_enchant_code = 'discount' and requested_enchant_level between 1 and 5)
    or (requested_enchant_code in ('duration','enchanter','weakness','daily','lucky') and requested_enchant_level between 1 and 6)
    or (requested_enchant_code in ('premium','curiosity') and requested_enchant_level between 1 and 3)
    or (requested_enchant_code in ('trapmaster','capybara') and requested_enchant_level = 0)
  );

commit;