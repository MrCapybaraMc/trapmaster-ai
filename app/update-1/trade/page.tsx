"use client";

import { FormEvent, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Enchant = { user_id:string; enchant_code:string; level:number; quantity:number; equipped_quantity:number };
type Offer = { id:string; seller_id:string; enchant_code:string; enchant_level:number; quantity:number; price_points:number; requested_enchant_code:string|null; requested_enchant_level:number|null; requested_quantity:number; created_at:string };
const names:Record<string,string> = {
 discount:"Zniżka", duration:"Długość", premium:"Premium", enchanter:"Enchantowiec",
 weakness:"Słabość", daily:"Daily", lucky:"Lucky", curiosity:"Ciekawicz",
 trapmaster:"TrapMaster", capybara:"Kapibarątko"
};
const fields="rounded-xl border border-white/10 bg-black/30 px-4 py-3 text-white";
export default function EnchantTradePage(){
 const [db]=useState(()=>typeof window==="undefined"?null as unknown as ReturnType<typeof createClient>:createClient());
 const [userId,setUserId]=useState("");
 const [inventory,setInventory]=useState<Enchant[]>([]);
 const [offers,setOffers]=useState<Offer[]>([]);
 const [code,setCode]=useState("discount");
 const [level,setLevel]=useState("1");
 const [quantity,setQuantity]=useState("1");
 const [price,setPrice]=useState("100");
 const [wantCode,setWantCode]=useState("");
 const [wantLevel,setWantLevel]=useState("1");
 const [wantQuantity,setWantQuantity]=useState("0");
 const [balance,setBalance]=useState(0);
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 async function load(){
  const {data:auth}=await db.auth.getUser();
  if(!auth.user){setMessage("Zaloguj się, aby handlować enchantami.");return;}
  setUserId(auth.user.id);
  const [{data:items},{data:list},{data:points}]=await Promise.all([
   db.from("tm_user_enchants").select("user_id,enchant_code,level,quantity,equipped_quantity").eq("user_id",auth.user.id).gt("quantity",0).order("enchant_code"),
   db.from("tm_enchant_trade_offers").select("id,seller_id,enchant_code,enchant_level,quantity,price_points,requested_enchant_code,requested_enchant_level,requested_quantity,created_at").eq("status","open").order("created_at",{ascending:false}).limit(100),
   db.from("daily_points").select("balance").eq("user_id",auth.user.id).maybeSingle()
  ]);
  setInventory((items??[]) as Enchant[]);setOffers((list??[]) as Offer[]);setBalance(points?.balance??0);
 }
 // eslint-disable-next-line react-hooks/set-state-in-effect, react-hooks/exhaustive-deps
 useEffect(()=>{void load();},[]);
 async function changeEquip(item:Enchant,action:"equip"|"unequip"){
  setBusy(true);setMessage("");
  const {error}=await db.rpc(action==="equip"?"tm_equip_enchant":"tm_unequip_enchant",{
   p_enchant_code:item.enchant_code,p_level:item.level,p_quantity:1
  });
  setBusy(false);setMessage(error?error.message:action==="equip"?"Enchant założony.":"Enchant zdjęty.");
  if(!error)await load();
 }
 async function createOffer(e:FormEvent){
  e.preventDefault();setBusy(true);setMessage("");
  const {error}=await db.rpc("tm_create_enchant_trade_offer",{p_enchant_code:code,p_level:Number(level),p_quantity:Number(quantity),p_price_points:Number(price),p_requested_enchant_code:wantQuantity==="0"?null:wantCode,p_requested_level:wantQuantity==="0"?null:Number(wantLevel),p_requested_quantity:Number(wantQuantity)});
  setBusy(false);setMessage(error?error.message:"Oferta wystawiona. Enchant został zabezpieczony do czasu sprzedaży lub anulowania.");
  if(!error)await load();
 }
 async function accept(id:string){
  if(!window.confirm("Kupić tę ofertę? Daily Points zostaną pobrane, a enchant trafi do Twojego ekwipunku."))return;
  setBusy(true);const {error}=await db.rpc("tm_accept_enchant_trade_offer",{p_offer_id:id});setBusy(false);
  setMessage(error?error.message:"Oferta kupiona.");if(!error)await load();
 }
 async function cancel(id:string){
  setBusy(true);const {error}=await db.rpc("tm_cancel_enchant_trade_offer",{p_offer_id:id});setBusy(false);
  setMessage(error?error.message:"Oferta anulowana, enchant wrócił do ekwipunku.");if(!error)await load();
 }
 const selected=inventory.find(x=>x.enchant_code===code&&x.level===Number(level));
 const levelCaps:Record<string,number>={discount:5,duration:6,premium:3,enchanter:6,weakness:6,daily:6,lucky:6,curiosity:3,trapmaster:0,capybara:0};
 const maxLevel=levelCaps[code]??0;
 const requestedMaxLevel=levelCaps[wantCode]??0;
 const owned=inventory.reduce((n,x)=>n+x.quantity,0);
 const equipped=inventory.reduce((n,x)=>n+x.equipped_quantity,0);
 return <section className="trade-hub relative w-full overflow-hidden px-4 py-8 text-white sm:px-8"><div className="trade-glow" /><div className="relative z-10 mx-auto max-w-6xl">
  <header className="trade-hero mb-8"><div><p className="text-xs font-black tracking-[.3em] text-emerald-200">TRAPMASTERS · EXCHANGE</p><h1 className="mt-2 text-4xl font-black sm:text-5xl">Giełda wymian</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">Twoje przedmioty, Twoje warunki. Przeglądaj oferty społeczności i zarządzaj wymianami w jednym miejscu.</p></div><div className="trade-hero-mark">⇄</div></header>
  {message&&<p role="status" className="mb-5 rounded-xl border border-white/10 bg-white/10 p-3">{message}</p>}
  <section className="mb-7 grid gap-4 sm:grid-cols-3">
   <article className="trade-stat trade-stat-green"><p className="text-sm text-white/60">Twoje Daily Points</p><p className="mt-2 text-3xl font-black text-emerald-300">{balance.toLocaleString("pl-PL")}</p></article>
   <article className="trade-stat"><p className="text-sm text-white/60">Posiadane enchanty</p><p className="mt-2 text-3xl font-black">{owned}/8</p></article>
   <article className="trade-stat trade-stat-purple"><p className="text-sm text-white/60">Założone enchanty</p><p className="mt-2 text-3xl font-black">{equipped}/3</p></article>
  </section>
  <section className="trade-panel mb-8"><h2 className="mb-3 text-xl font-bold">Twój ekwipunek</h2>
   <div className="space-y-2">{inventory.map(item=><article key={item.enchant_code+item.level} className="trade-row flex flex-wrap items-center justify-between gap-3 rounded-xl p-3">
    <div><strong>{names[item.enchant_code]??item.enchant_code}{item.level? " · poziom "+item.level:""}</strong><p className="mt-1 text-xs text-white/55">Sztuki: {item.quantity} · Założone: {item.equipped_quantity}</p></div>
    <div className="flex gap-2"><button disabled={busy||item.quantity<=item.equipped_quantity||equipped>=3} onClick={()=>void changeEquip(item,"equip")} className="rounded-lg border border-purple-300/30 bg-purple-500/15 px-3 py-2 text-sm font-bold disabled:opacity-40">Załóż 1</button><button disabled={busy||item.equipped_quantity<=0} onClick={()=>void changeEquip(item,"unequip")} className="rounded-lg border border-white/15 px-3 py-2 text-sm disabled:opacity-40">Zdejmij 1</button></div>
   </article>)}{!inventory.length&&<p className="text-sm text-white/50">Ekwipunek jest pusty. Enchanty pojawią się tutaj po zdobyciu ich w systemie.</p>}</div>
   <p className="mt-3 text-xs text-white/40">Limit: 8 posiadanych enchantów łącznie, z czego maksymalnie 3 mogą być założone jednocześnie.</p>
  </section>
  <form onSubmit={createOffer} className="trade-panel trade-create mb-8 grid gap-3"><h2 className="text-xl font-bold">Utwórz ofertę wymiany</h2>
   <select className={"trade-field "+fields} value={code} onChange={e=>{setCode(e.target.value);setLevel(e.target.value==="trapmaster"||e.target.value==="capybara"?"0":"1");}}>{Object.entries(names).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
   <select className={fields} value={level} onChange={e=>setLevel(e.target.value)}>{Array.from({length:maxLevel+1},(_,i)=>maxLevel===0?0:i+1).map(x=><option key={x} value={x}>{x===0?"Bez poziomu":"Poziom "+x}</option>)}</select>
   <p className="text-sm text-white/60">Dostępna ilość (bez założonych): {(selected?.quantity??0)-(selected?.equipped_quantity??0)}</p>
   <input className={fields} type="number" min="1" max={Math.max(1,(selected?.quantity??0)-(selected?.equipped_quantity??0))} value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="Ilość"/>
   <input className={fields} type="number" min="0" step="1" value={price} onChange={e=>setPrice(e.target.value)} placeholder="Cena w Daily Points (0 = bez punktów)"/>
   <h3 className="mt-2 font-semibold">Opcjonalnie: czego oczekujesz w zamian?</h3>
   <select className={fields} value={wantCode} onChange={e=>{setWantCode(e.target.value);setWantQuantity(e.target.value?"1":"0");setWantLevel((levelCaps[e.target.value]??0)===0?"0":"1");}}><option value="">Tylko Daily Points</option>{Object.entries(names).map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
   {wantCode&&<><select className={fields} value={wantLevel} onChange={e=>setWantLevel(e.target.value)}>{Array.from({length:requestedMaxLevel+1},(_,i)=>requestedMaxLevel===0?0:i+1).map(x=><option key={x} value={x}>{x===0?"Bez poziomu":"Poziom "+x}</option>)}</select><input className={fields} type="number" min="1" max="99" value={wantQuantity} onChange={e=>setWantQuantity(e.target.value)} placeholder="Ilość wymaganego enchantu"/></>}
   <p className="text-xs text-white/50">Możesz ustawić cenę w Daily Points, wymagać innego enchantu albo połączyć oba warunki. Założonych enchantów nie można wystawić.</p>
   <button disabled={busy||!userId||!selected||Number(quantity)>selected.quantity-selected.equipped_quantity||Number(quantity)<1||Number(price)<0||(Number(price)===0&&Number(wantQuantity)===0)} className="rounded-xl bg-purple-600 px-5 py-3 font-bold disabled:opacity-40">{busy?"Przetwarzanie…":"Wystaw ofertę"}</button>
   {!inventory.length&&<p className="text-sm text-amber-200">Nie masz jeszcze enchantów w ekwipunku. Gdy system losowania zacznie przyznawać enchanty na konto, pojawią się tutaj do wystawienia.</p>}
  </form>
  <section className="trade-panel"><h2 className="mb-4 text-xl font-bold">Oferty społeczności</h2><div className="space-y-3">{offers.map(o=><article key={o.id} className="trade-offer flex flex-wrap items-center justify-between gap-3 rounded-xl p-4"><div><strong>{names[o.enchant_code]??o.enchant_code} {o.enchant_level?"· poziom "+o.enchant_level:""}</strong><p className="mt-1 text-sm text-white/60">Ilość: {o.quantity} · Sprzedający: {o.seller_id===userId?"Ty":o.seller_id.slice(0,8)}</p><p className="mt-1 text-sm text-emerald-300">{o.price_points.toLocaleString("pl-PL")} Daily Points{o.requested_enchant_code?" + "+(names[o.requested_enchant_code]??o.requested_enchant_code)+" poziom "+o.requested_enchant_level+" × "+o.requested_quantity:""}</p></div><div className="flex gap-2">{o.seller_id===userId?<button disabled={busy} onClick={()=>void cancel(o.id)} className="rounded-lg border border-white/20 px-3 py-2 text-sm">Anuluj</button>:<button disabled={busy||!userId} onClick={()=>void accept(o.id)} className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-bold">Kup</button>}</div></article>)}{!offers.length&&<p className="text-white/50">Brak aktywnych ofert. Wystaw pierwszą!</p>}</div></section>
  <p className="mt-5 text-xs text-white/40">Transakcje są wykonywane po stronie bazy. Limit 8/3 jest sprawdzany również przez bazę danych, nie tylko interfejs.</p>
 </div>
  <style jsx>{`
   .trade-hub{background:#080b13;min-height:70vh}
   .trade-glow{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 10% 0%,rgba(16,185,129,.16),transparent 40%),radial-gradient(ellipse at 90% 25%,rgba(139,92,246,.18),transparent 42%),linear-gradient(180deg,#0b1220,#080b13)}
   .trade-hero{display:flex;align-items:center;justify-content:space-between;gap:24px;padding:28px;border:1px solid rgba(167,243,208,.16);border-radius:28px;background:linear-gradient(120deg,rgba(6,78,59,.35),rgba(17,24,39,.88) 58%,rgba(76,29,149,.24));box-shadow:0 24px 70px rgba(0,0,0,.24)}
   .trade-hero-mark{display:grid;place-items:center;flex:none;width:92px;height:92px;border:1px solid rgba(167,243,208,.25);border-radius:28px;background:linear-gradient(145deg,rgba(16,185,129,.2),rgba(139,92,246,.2));color:#a7f3d0;font-size:52px;box-shadow:0 0 42px rgba(16,185,129,.12)}
   .trade-stat,.trade-panel{border:1px solid rgba(255,255,255,.1);border-radius:22px;background:linear-gradient(145deg,rgba(24,30,45,.94),rgba(10,13,23,.96));box-shadow:0 16px 42px rgba(0,0,0,.2)}
   .trade-stat{padding:21px}.trade-stat-green{border-color:rgba(52,211,153,.22)}.trade-stat-purple{border-color:rgba(167,139,250,.22)}
   .trade-panel{padding:22px}.trade-create{border-color:rgba(167,139,250,.28);background:linear-gradient(145deg,rgba(35,25,60,.75),rgba(12,14,26,.98))}
   .trade-field{width:100%;border:1px solid rgba(255,255,255,.14);border-radius:13px;background:#111827;color:#fff;outline:none;transition:border-color .2s,box-shadow .2s}
   .trade-field:focus{border-color:rgba(167,139,250,.75);box-shadow:0 0 0 3px rgba(139,92,246,.14)}
   .trade-field option{background:#111827;color:#fff}
   .trade-row{border:1px solid rgba(255,255,255,.07);background:linear-gradient(90deg,rgba(255,255,255,.06),rgba(255,255,255,.025))}
   .trade-offer{border:1px solid rgba(255,255,255,.1);background:linear-gradient(100deg,rgba(16,185,129,.07),rgba(255,255,255,.035));transition:border-color .2s,transform .2s}
   .trade-offer:hover{border-color:rgba(110,231,183,.28);transform:translateY(-1px)}
   @media(max-width:600px){.trade-hero{padding:20px}.trade-hero-mark{width:64px;height:64px;border-radius:20px;font-size:36px}.trade-panel{padding:16px}}
  `}</style>
</section>;
}
