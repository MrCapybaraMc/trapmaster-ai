begin;
alter table public.tm_user_enchants add column if not exists equipped_quantity integer not null default 0;
alter table public.tm_user_enchants drop constraint if exists tm_user_enchants_equipped_quantity_check;
alter table public.tm_user_enchants add constraint tm_user_enchants_equipped_quantity_check check (equipped_quantity>=0 and equipped_quantity<=quantity);
create or replace function public.tm_enforce_enchant_inventory_limits() returns trigger language plpgsql security definer set search_path='' as $$
declare owned_total integer; equipped_total integer;
begin
 perform pg_advisory_xact_lock(hashtextextended(new.user_id::text,0));
 select coalesce(sum(quantity),0),coalesce(sum(equipped_quantity),0) into owned_total,equipped_total from public.tm_user_enchants where user_id=new.user_id and not (enchant_code=new.enchant_code and level=new.level);
 owned_total:=owned_total+new.quantity; equipped_total:=equipped_total+new.equipped_quantity;
 if owned_total>8 then raise exception 'Limit ekwipunku wynosi 8 enchantów.'; end if;
 if equipped_total>3 then raise exception 'Możesz mieć założone maksymalnie 3 enchanty.'; end if;
 if new.equipped_quantity>new.quantity then raise exception 'Nie możesz założyć większej liczby enchantów niż posiadasz.'; end if;
 return new;
end; $$;
drop trigger if exists tm_enchant_inventory_limits on public.tm_user_enchants;
create trigger tm_enchant_inventory_limits before insert or update of user_id,enchant_code,level,quantity,equipped_quantity on public.tm_user_enchants for each row execute function public.tm_enforce_enchant_inventory_limits();
create or replace function public.tm_equip_enchant(p_enchant_code text,p_level integer,p_quantity integer default 1) returns void language plpgsql security definer set search_path='' as $$
declare current_row public.tm_user_enchants%rowtype; equipped_total integer;
begin
 if auth.uid() is null then raise exception 'Musisz się zalogować.'; end if;
 if p_quantity is null or p_quantity<1 then raise exception 'Nieprawidłowa ilość.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 select * into current_row from public.tm_user_enchants where user_id=auth.uid() and enchant_code=p_enchant_code and level=p_level for update;
 if not found or current_row.quantity-current_row.equipped_quantity<p_quantity then raise exception 'Nie masz tylu wolnych enchantów tego typu.'; end if;
 select coalesce(sum(equipped_quantity),0) into equipped_total from public.tm_user_enchants where user_id=auth.uid();
 if equipped_total+p_quantity>3 then raise exception 'Możesz mieć założone maksymalnie 3 enchanty.'; end if;
 update public.tm_user_enchants set equipped_quantity=equipped_quantity+p_quantity,updated_at=now() where user_id=auth.uid() and enchant_code=p_enchant_code and level=p_level;
end; $$;
create or replace function public.tm_unequip_enchant(p_enchant_code text,p_level integer,p_quantity integer default 1) returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null then raise exception 'Musisz się zalogować.'; end if;
 if p_quantity is null or p_quantity<1 then raise exception 'Nieprawidłowa ilość.'; end if;
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 update public.tm_user_enchants set equipped_quantity=equipped_quantity-p_quantity,updated_at=now() where user_id=auth.uid() and enchant_code=p_enchant_code and level=p_level and equipped_quantity>=p_quantity;
 if not found then raise exception 'Nie masz tylu założonych enchantów.'; end if;
end; $$;
revoke all on function public.tm_equip_enchant(text,integer,integer) from public,anon;
revoke all on function public.tm_unequip_enchant(text,integer,integer) from public,anon;
grant execute on function public.tm_equip_enchant(text,integer,integer) to authenticated;
grant execute on function public.tm_unequip_enchant(text,integer,integer) to authenticated;
commit;