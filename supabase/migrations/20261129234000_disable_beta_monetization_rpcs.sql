-- Disable public purchase, discount, points and enchant RPCs on Beta.
-- Keep historical orders, point balances and audit rows intact.
revoke execute on function public.create_order(text,text,text) from public, anon, authenticated;
revoke execute on function public.get_discount_code_discount(text,text) from public, anon, authenticated;
revoke execute on function public.tm_create_order_with_donation(text,text,text,numeric) from public, anon, authenticated;
revoke execute on function public.tm_create_gift_order(text,text,text) from public, anon, authenticated;
revoke execute on function public.tm_redeem_supercombo(text) from public, anon, authenticated;
revoke execute on function public.review_order(uuid,text) from public, anon, authenticated;
revoke execute on function public.redeem_points_shop(text) from public, anon, authenticated;
revoke execute on function public.claim_daily_reward() from public, anon, authenticated;
revoke execute on function public.redeem_daily_access() from public, anon, authenticated;
revoke execute on function public.tm_transfer_daily_points(uuid,bigint) from public, anon, authenticated;
revoke execute on function public.tm_transfer_daily_points_to_nick(text,bigint) from public, anon, authenticated;
revoke execute on function public.tm_draw_enchant(text) from public, anon, authenticated;
revoke execute on function public.tm_equip_enchant(text,integer,integer) from public, anon, authenticated;
revoke execute on function public.tm_unequip_enchant(text,integer,integer) from public, anon, authenticated;
revoke execute on function public.tm_create_enchant_trade_offer(text,integer,integer,bigint,text,integer,integer) from public, anon, authenticated;
revoke execute on function public.tm_accept_enchant_trade_offer(uuid) from public, anon, authenticated;
revoke execute on function public.tm_cancel_enchant_trade_offer(uuid) from public, anon, authenticated;
