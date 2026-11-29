"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Tier = "basic" | "medium" | "best";
type DrawResult = { enchant_code: string; enchant_level: number; remaining_balance: number };
const tiers: { id: Tier; name: string; cost: number; range: string; duration: number; tone: string }[] = [
  { id: "basic", name: "Podstawowe zaklinanie", cost: 350, range: "Poziomy I–II", duration: 1500, tone: "basic" },
  { id: "medium", name: "Wzmocnione zaklinanie", cost: 600, range: "Poziomy I–IV", duration: 2500, tone: "medium" },
  { id: "best", name: "Mistrzowskie zaklinanie", cost: 1000, range: "Wszystkie dostępne poziomy", duration: 3800, tone: "best" },
];
const enchantNames: Record<string, string> = {
  discount: "Zniżka", duration: "Długość", premium: "Premium", enchanter: "Enchantowiec",
  weakness: "Słabość", daily: "Daily", lucky: "Lucky", curiosity: "Ciekawicz",
  trapmaster: "TrapMaster", capybara: "Kapibarątko",
};
const icons: Record<string, string> = {
  discount: "💎", duration: "⏳", premium: "👑", enchanter: "📖", weakness: "🕸️",
  daily: "☀️", lucky: "🍀", curiosity: "🔮", trapmaster: "🧿", capybara: "🐹",
};

export default function EnchantingTablePage() {
  const [db] = useState(() => typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient());
  const [userId, setUserId] = useState("");
  const [balance, setBalance] = useState(0);
  const [owned, setOwned] = useState(0);
  const [inventory, setInventory] = useState<{enchant_code:string;level:number;quantity:number;equipped_quantity:number}[]>([]);
  const [streak, setStreak] = useState(0);
  const [lastClaimAt, setLastClaimAt] = useState<string | null>(null);
  const [inventoryBusy, setInventoryBusy] = useState<string | null>(null);
  const [clockNow, setClockNow] = useState(0);
  const [busyTier, setBusyTier] = useState<Tier | null>(null);
  const [reveal, setReveal] = useState<DrawResult | null>(null);
  const [message, setMessage] = useState("");

  async function refresh() {
    const { data: auth } = await db.auth.getUser();
    if (!auth.user) { setUserId(""); return; }
    setUserId(auth.user.id);
    const [{ data: points, error: pointsError }, { data: items, error: itemsError }, { data: profile, error: profileError }] = await Promise.all([
      db.from("daily_points").select("balance").eq("user_id", auth.user.id).maybeSingle(),
      db.from("tm_user_enchants").select("enchant_code,level,quantity,equipped_quantity").eq("user_id", auth.user.id).order("enchant_code"),
      db.from("profiles").select("daily_streak,last_daily_claim_at").eq("user_id", auth.user.id).maybeSingle(),
    ]);
    if (pointsError || itemsError || profileError) setMessage("Nie udało się wczytać wszystkich danych konta. Odśwież stronę; jeśli problem wróci, zgłoś błąd.");
    setBalance(points?.balance ?? 0);
    const rows = items ?? [];
    setInventory(rows as typeof inventory);
    setOwned(rows.reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0));
    setStreak(profile?.daily_streak ?? 0);
    setLastClaimAt(profile?.last_daily_claim_at ?? null);
  }

  useEffect(() => { void refresh(); setClockNow(Date.now()); const timer = window.setInterval(() => setClockNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);

  async function changeEquipment(item: {enchant_code:string;level:number}, action:"equip"|"unequip") {
    const key = item.enchant_code + ":" + item.level;
    setInventoryBusy(key);
    const { error } = await db.rpc(action === "equip" ? "tm_equip_enchant" : "tm_unequip_enchant", { p_enchant_code:item.enchant_code, p_level:item.level, p_quantity:1 });
    if (error) setMessage(error.message); else setMessage(action === "equip" ? "Enchant założony." : "Enchant zdjęty.");
    await refresh();
    setInventoryBusy(null);
  }

  async function draw(tier: typeof tiers[number]) {
    if (!userId) { setMessage("Zaloguj się, aby zaklinać enchanty."); return; }
    if (owned >= 8) { setMessage("Ekwipunek jest pełny (8/8). Wymień lub załóż posiadane enchanty przed kolejnym losowaniem."); return; }
    if (balance < tier.cost) { setMessage("Masz za mało Daily Points na ten pakiet."); return; }
    setMessage("");
    setReveal(null);
    setBusyTier(tier.id);
    const { data, error } = await db.rpc("tm_draw_enchant", { p_tier: tier.id });
    if (error) {
      setBusyTier(null);
      setMessage(error.message);
      await refresh();
      return;
    }
    await new Promise<void>(resolve => window.setTimeout(resolve, tier.duration));
    const result = Array.isArray(data) ? data[0] : data;
    setReveal(result as DrawResult);
    setBusyTier(null);
    await refresh();
  }

  const roman = (level: number) => ["", "I", "II", "III", "IV", "V", "VI"][level] ?? "";
  const cooldownMs = lastClaimAt ? Math.max(0, 24 * 60 * 60 * 1000 - (clockNow - new Date(lastClaimAt).getTime())) : 0;
  const cooldownText = cooldownMs > 0 ? `${Math.floor(cooldownMs / 3600000)} godz. ${Math.floor((cooldownMs % 3600000) / 60000)} min` : "Nagroda może być dostępna";
  return (
    <section className="enchant-page relative w-full overflow-hidden px-4 py-8 text-white sm:px-7">
      <div className="enchant-backdrop" />
      <div className="relative z-10 mx-auto max-w-6xl">
        <section className="mb-6 grid gap-4 md:grid-cols-[1.3fr_.7fr]">
          <div className="rounded-3xl border border-violet-300/20 bg-gradient-to-br from-[#21163d]/95 via-[#151727]/95 to-[#10121b]/95 p-6 shadow-2xl">
            <p className="text-xs font-black tracking-[.3em] text-violet-300">MAGIC FORGE · TRAPMASTERS</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">Zaklinaj ekwipunek. Rozwijaj konto.</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">Wybierz pakiet i poznaj nowe możliwości swojego ekwipunku. Zdobyte enchanty trafiają bezpośrednio na konto.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <article className="rounded-2xl border border-amber-300/20 bg-[#17150f]/90 p-5"><p className="text-xs text-white/55">Daily Points</p><p className="mt-2 text-3xl font-black text-amber-200">{balance.toLocaleString("pl-PL")}</p></article>
            <article className="rounded-2xl border border-violet-300/20 bg-[#171321]/90 p-5"><p className="text-xs text-white/55">Ekwipunek</p><p className="mt-2 text-3xl font-black text-violet-200">{owned}/8</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-black/50"><div className="h-full rounded-full bg-violet-400 transition-all" style={{ width: Math.min(100, owned / 8 * 100) + "%" }} /></div></article>
          </div>
        </section>

        <section className="mb-6 grid gap-3 sm:grid-cols-2"><article className="rounded-2xl border border-amber-300/20 bg-[#17150f]/90 p-4"><p className="text-xs text-white/55">Seria Daily</p><p className="mt-1 text-2xl font-black text-amber-200">{streak} dni</p><p className="mt-1 text-xs text-white/55">Status nagrody: {cooldownText}</p></article><article className="rounded-2xl border border-violet-300/20 bg-[#171321]/90 p-4"><p className="text-xs text-white/55">Założone enchanty</p><p className="mt-1 text-2xl font-black text-violet-200">{inventory.reduce((sum,item)=>sum+item.equipped_quantity,0)}/3</p><p className="mt-1 text-xs text-white/55">Maksymalnie 3 aktywne enchanty</p></article></section>
        {message && <p role="status" className="mb-5 rounded-xl border border-amber-300/20 bg-amber-500/10 p-4 text-sm text-amber-100">{message}</p>}
        <section className="mb-6 rounded-2xl border border-white/10 bg-[#11121e] p-5"><h2 className="text-lg font-black">Twój ekwipunek enchantów</h2>{inventory.length ? <div className="mt-3 grid gap-2 sm:grid-cols-2">{inventory.map(item=><article key={item.enchant_code+":"+item.level} className="flex items-center justify-between gap-3 rounded-xl bg-white/5 p-3"><div><p className="font-bold">{icons[item.enchant_code]??"✨"} {enchantNames[item.enchant_code]??item.enchant_code} {item.level>0?"· "+roman(item.level):""}</p><p className="text-xs text-white/50">W ekwipunku: {item.quantity} · Założone: {item.equipped_quantity}</p></div><div className="flex shrink-0 gap-1">{item.quantity-item.equipped_quantity>0&&<button type="button" disabled={!!inventoryBusy} onClick={()=>void changeEquipment(item,"equip")} className="rounded-lg bg-violet-400/20 px-2 py-1 text-xs font-bold text-violet-100 disabled:opacity-40">{inventoryBusy===item.enchant_code+":"+item.level?"…":"Załóż"}</button>}{item.equipped_quantity>0&&<button type="button" disabled={!!inventoryBusy} onClick={()=>void changeEquipment(item,"unequip")} className="rounded-lg bg-white/10 px-2 py-1 text-xs font-bold disabled:opacity-40">Zdejmij</button>}</div></article>)}</div> : <p className="mt-2 text-sm text-white/50">Nie masz jeszcze enchantów.</p>}</section>
        {!userId && <p className="mb-5 rounded-xl border border-amber-300/20 bg-amber-500/10 p-4 text-sm text-amber-100">Zaloguj się, aby korzystać ze stołu zaklinania.</p>}

        <section className="mb-6 grid gap-4 lg:grid-cols-[.95fr_1.05fr]">
          <div className="relative flex min-h-[310px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-violet-300/20 bg-[#0c0d18] p-6 text-center shadow-2xl">
            {busyTier ? (
              <div className={"magic-stage " + busyTier}>
                {busyTier==="basic" ? (
                  <div className="basic-ritual">
                    <div className="magic-ring ring-one" /><div className="magic-ring ring-two" />
                    <div className="rune-orbit"><span>ᛟ</span><span>✦</span><span>ᚱ</span><span>✧</span><span>ᚷ</span><span>✺</span></div>
                    <div className="basic-seal">📖</div><p className="magic-caption">Runy łączą się w zaklęcie…</p>
                  </div>
                ) : busyTier==="medium" ? (
                  <div className="chest-ritual">
                    <div className="chest-glow" /><div className="chest-rays">✦ ✧ ✦</div>
                    <div className="chest-lid">▰</div><div className="chest-box">▣</div>
                    <p className="magic-caption">Pieczęć skrzyni ustępuje…</p>
                  </div>
                ) : (
                  <div className="best-ritual">
                    <div className="best-galaxy" /><div className="best-star star-a">✦</div><div className="best-star star-b">✧</div><div className="best-star star-c">✹</div><div className="best-core">👑</div>
                    <p className="magic-caption">Przebudzenie mocy TrapMasters…</p>
                  </div>
                )}
              </div>
            ) : reveal ? (
              <div className="reveal-card">
                <div className="text-xs font-black tracking-[.35em] text-emerald-300">"ZAKLINANIE ZAKOŃCZONE"</div>
                <div className="mt-5 text-7xl">{icons[reveal.enchant_code] ?? "✨"}</div>
                <h2 className="mt-4 text-3xl font-black">{enchantNames[reveal.enchant_code] ?? reveal.enchant_code}</h2>
                <p className="mt-2 text-lg font-bold text-violet-200">{reveal.enchant_level ? "Poziom " + roman(reveal.enchant_level) : "Enchant specjalny · bez poziomu"}</p>
                <p className="mt-3 text-sm text-white/55">"Enchant dodany do Twojego ekwipunku."</p>
                <button onClick={() => { setReveal(null); }} className="mt-6 rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold hover:bg-white/15">Zamknij</button>
              </div>
            ) : (
              <div className="max-w-sm">
                <div className="mx-auto grid h-24 w-24 place-items-center rounded-3xl border border-violet-300/20 bg-violet-500/10 text-5xl shadow-[0_0_50px_rgba(139,92,246,.2)]">📖</div>
                <h2 className="mt-5 text-xl font-black">Twoja księga czeka</h2>
                <p className="mt-2 text-sm leading-6 text-white/55">Wybierz pakiet poniżej. Każdy poziom ma własną oprawę i animację zaklinania.</p>
              </div>
            )}
          </div>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {tiers.map((tier, index) => (
            <article key={tier.id} className={"tier-card tier-" + tier.id}>
              <div className="flex items-center justify-between"><span className="text-xs font-black uppercase tracking-[.22em]">{tier.id==="basic"?"I · BASIC":tier.id==="medium"?"II · MEDIUM":"III · BEST"}</span><span className="text-2xl">{index===0?"🟩":index===1?"🟪":"🌟"}</span></div>
              <h3 className="mt-3 text-xl font-black">{tier.name}</h3>
              <p className="mt-2 text-sm text-white/60">{tier.range}</p>
              <div className="mt-5 flex items-baseline gap-2"><strong className="text-3xl">{tier.cost.toLocaleString("pl-PL")}</strong><span className="text-xs text-white/50">DAILY POINTS</span></div>
              <button onClick={() => void draw(tier)} disabled={!userId||!!busyTier||owned>=8||balance<tier.cost} className="mt-5 w-full rounded-xl bg-white px-4 py-3 font-black text-[#15131e] transition hover:-translate-y-0.5 hover:bg-violet-100 disabled:cursor-not-allowed disabled:opacity-35">{busyTier===tier.id?"Zaklinanie…":"ZAKLINAJ"}</button>
              <p className="mt-3 text-center text-[11px] text-white/40">{tier.id==="basic"?"Krótka animacja":tier.id==="medium"?"Dłuższe runy i wir energii":"Pełny rytuał, rozbłysk i finał"}</p>
            </article>
          ))}
        </section>

        <div className="mt-6 rounded-2xl border border-violet-300/15 bg-violet-500/5 p-4 text-xs leading-6 text-white/60"><p className="font-black uppercase tracking-[.18em] text-violet-200">Maksymalne poziomy enchantów</p><p className="mt-2">Zniżka: <strong className="text-white">V</strong> · Długość, Enchantowiec, Słabość, Daily i Lucky: <strong className="text-white">VI</strong> · Premium i Ciekawicz: <strong className="text-white">III</strong> · TrapMaster i Kapibarątko: <strong className="text-white">bez poziomu</strong>.</p><p className="mt-2">Żaden enchant nie może osiągnąć poziomu VII. Limit ekwipunku: 8 sztuk.</p></div>
      </div>
      <style jsx>{`
        .basic-ritual,.chest-ritual,.best-ritual{position:relative;width:260px;height:220px;display:flex;align-items:center;justify-content:center;flex-direction:column;isolation:isolate}
        .basic-seal{z-index:2;display:grid;place-items:center;width:82px;height:82px;border:1px solid rgba(196,181,253,.7);border-radius:24px;background:linear-gradient(145deg,#31204f,#11101d);font-size:42px;box-shadow:0 0 42px rgba(167,139,250,.5);animation:seal-pulse 1.1s ease-in-out infinite alternate}
        .rune-orbit{position:absolute;inset:15px;border:1px solid rgba(196,181,253,.28);border-radius:50%;animation:orbit 5s linear infinite}
        .rune-orbit span{position:absolute;color:#ddd6fe;font-size:23px;text-shadow:0 0 16px #a78bfa}
        .rune-orbit span:nth-child(1){left:48%;top:-12px}.rune-orbit span:nth-child(2){right:2px;top:28%}.rune-orbit span:nth-child(3){right:18px;bottom:2px}.rune-orbit span:nth-child(4){left:8px;bottom:20px}.rune-orbit span:nth-child(5){left:-8px;top:28%}.rune-orbit span:nth-child(6){left:42%;bottom:-15px}
        .chest-glow{position:absolute;width:180px;height:100px;border-radius:50%;background:rgba(251,191,36,.28);filter:blur(28px);animation:chest-glow 1.1s ease-in-out infinite alternate}
        .chest-box{z-index:2;font-size:86px;line-height:1;color:#fbbf24;text-shadow:0 8px 0 #713f12,0 0 28px rgba(251,191,36,.8);animation:chest-bounce 1.1s ease-in-out infinite}
        .chest-lid{position:absolute;z-index:3;top:46px;color:#fde68a;font-size:48px;transform-origin:20% 90%;animation:lid-open 2.5s ease-in-out infinite}
        .chest-rays{position:absolute;top:10px;color:#fde68a;letter-spacing:18px;font-size:23px;animation:rays 1s ease-in-out infinite alternate}
        .best-galaxy{position:absolute;width:190px;height:190px;border-radius:50%;background:conic-gradient(from 0deg,transparent,#8b5cf6,transparent,#22d3ee,transparent,#fbbf24,transparent);filter:blur(3px);animation:orbit 5s linear infinite;box-shadow:0 0 55px rgba(139,92,246,.55)}
        .best-core{z-index:2;display:grid;place-items:center;width:92px;height:92px;border-radius:50%;border:1px solid rgba(253,230,138,.8);background:radial-gradient(circle,#6d28d9,#17102e 70%);font-size:45px;box-shadow:0 0 55px rgba(250,204,21,.55);animation:seal-pulse .8s ease-in-out infinite alternate}
        .best-star{position:absolute;color:#fef3c7;font-size:26px;text-shadow:0 0 18px #fbbf24;animation:star-flash .8s ease-in-out infinite alternate}
        .star-a{top:12px;left:40px}.star-b{right:25px;top:70px;animation-delay:.2s}.star-c{left:42px;bottom:28px;animation-delay:.4s}
        @keyframes orbit{to{transform:rotate(360deg)}}@keyframes seal-pulse{to{transform:scale(1.09);box-shadow:0 0 65px rgba(167,139,250,.85)}}@keyframes chest-glow{to{opacity:.95;transform:scale(1.25)}}@keyframes chest-bounce{50%{transform:translateY(-9px) scale(1.04)}}@keyframes lid-open{0%,20%{transform:rotate(0)}65%,100%{transform:rotate(-32deg) translateY(-9px)}}@keyframes rays{to{opacity:.35;transform:scale(1.2)}}@keyframes star-flash{to{opacity:.35;transform:scale(.7)}}
        .enchant-page{background:#080912}
        .enchant-backdrop{position:absolute;inset:0;background:radial-gradient(ellipse at 18% 0%,rgba(124,58,237,.22),transparent 42%),radial-gradient(ellipse at 85% 55%,rgba(14,165,233,.12),transparent 45%),linear-gradient(180deg,#0b0c18,#080912)}
        .minecraft-panel{background:linear-gradient(145deg,#8b8790,#65616b);border:3px solid #aaa4b0;box-shadow:inset 2px 2px 0 #d5d0d8,inset -3px -3px 0 #45414b}
        .inventory-slot{height:112px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:7px;background:linear-gradient(145deg,#45414b,#302d36);border:3px solid #aaa4b0;box-shadow:inset 2px 2px 0 #6c6672,inset -3px -3px 0 #211f26;color:#fff}
        .inventory-slot small{font-size:10px;font-weight:800;letter-spacing:.1em;color:#e5dfee}
        .price-slot{display:flex;min-height:84px;flex-direction:column;align-items:center;justify-content:center;gap:1px;background:#46414d;border:2px solid #aaa4b0;box-shadow:inset 1px 1px 0 #6f6976;color:#e6e1ea}
        .price-slot strong{font-size:16px}.price-slot small{font-size:9px;font-weight:900;opacity:.65}
        .medium-slot{border-color:#c4a4ff;background:#403454}.best-slot{border-color:#f5d477;background:#4b402a}
        .tier-card{border:1px solid rgba(255,255,255,.12);border-radius:22px;padding:22px;background:linear-gradient(145deg,rgba(26,27,43,.98),rgba(14,15,25,.98));box-shadow:0 16px 35px rgba(0,0,0,.25)}
        .tier-basic{border-color:rgba(52,211,153,.28)}.tier-medium{border-color:rgba(167,139,250,.38);box-shadow:0 12px 35px rgba(109,40,217,.12)}.tier-best{border-color:rgba(250,204,21,.45);box-shadow:0 12px 45px rgba(234,179,8,.12)}
        .magic-stage{position:relative;width:240px;height:240px;display:grid;place-items:center}
        .magic-aura{position:absolute;width:135px;height:135px;border-radius:50%;background:radial-gradient(circle,rgba(167,139,250,.55),rgba(124,58,237,.12) 55%,transparent 72%);filter:blur(4px);animation:aura 1.2s ease-in-out infinite alternate}
        .magic-ring{position:absolute;border:2px solid rgba(196,181,253,.5);border-radius:50%;animation:spin 4s linear infinite}
        .ring-one{width:125px;height:125px}.ring-two{width:175px;height:175px;border-style:dashed;animation-duration:7s;animation-direction:reverse}.ring-three{width:220px;height:220px;border-color:rgba(255,255,255,.12);animation-duration:11s}
        .magic-book{z-index:2;font-size:72px;filter:drop-shadow(0 0 18px rgba(196,181,253,.8));animation:float .9s ease-in-out infinite alternate}
        .magic-caption{position:absolute;bottom:-17px;left:-30px;right:-30px;font-size:11px;font-weight:900;letter-spacing:.16em;color:#ddd6fe;text-transform:uppercase}
        .magic-rune{position:absolute;color:#ddd6fe;font-size:24px;animation:orbit 2.8s linear infinite}.rune-one{top:0;left:45%}.rune-two{right:0;top:43%;animation-delay:-.7s}.rune-three{bottom:0;left:42%;animation-delay:-1.4s}.rune-four{left:0;top:43%;animation-delay:-2.1s}
        .magic-stage.medium .magic-ring{border-color:rgba(196,181,253,.8);filter:drop-shadow(0 0 8px #a78bfa);animation-duration:2.5s}
        .magic-stage.medium .magic-aura{background:radial-gradient(circle,rgba(168,85,247,.7),rgba(91,33,182,.18) 58%,transparent 75%);animation-duration:.7s}
        .magic-stage.best .magic-ring{border-width:3px;border-color:rgba(250,204,21,.85);filter:drop-shadow(0 0 12px #facc15);animation-duration:1.6s}
        .magic-stage.best .ring-two{width:205px;height:205px;border-style:dotted}.magic-stage.best .ring-three{width:245px;height:245px;border-color:rgba(250,204,21,.35)}
        .magic-stage.best .magic-aura{background:radial-gradient(circle,rgba(250,204,21,.65),rgba(217,119,6,.2) 58%,transparent 75%);animation-duration:.45s}
        .magic-stage.best .magic-book{filter:drop-shadow(0 0 26px rgba(250,204,21,1));animation-duration:.35s}
        .reveal-card{position:relative;isolation:isolate;animation:reveal .7s cubic-bezier(.2,.8,.2,1) both}.reveal-card:before{content:"";position:absolute;z-index:-1;inset:-38px;border-radius:50%;background:radial-gradient(circle,rgba(167,139,250,.28),rgba(34,211,238,.10) 42%,transparent 72%);animation:reveal-aura 1.4s ease-out both}.reveal-card:after{content:"✦   ✧   ✦";position:absolute;left:50%;top:24px;width:230px;transform:translateX(-50%);color:#e9d5ff;letter-spacing:1.2em;font-size:15px;text-shadow:0 0 16px #a78bfa;animation:reveal-sparks 1.2s ease-out both;pointer-events:none}
        @keyframes reveal-aura{0%{opacity:0;transform:scale(.35)}45%{opacity:1}100%{opacity:.35;transform:scale(1.25)}}@keyframes reveal-sparks{0%{opacity:0;top:50%;letter-spacing:2em}35%{opacity:1}100%{opacity:0;top:4px;letter-spacing:1.2em}}@keyframes spin{to{transform:rotate(360deg)}}@keyframes orbit{to{transform:rotate(360deg) translateX(12px) rotate(-360deg)}}@keyframes aura{to{transform:scale(1.35);opacity:.65}}@keyframes float{to{transform:translateY(-13px) rotate(4deg)}}@keyframes reveal{from{opacity:0;transform:scale(.75) translateY(15px);filter:blur(8px)}to{opacity:1;transform:scale(1);filter:blur(0)}}
        @media(prefers-reduced-motion:reduce){.magic-stage *,.reveal-card{animation-duration:.01ms!important;animation-iteration-count:1!important;transition:none!important}}
      `}</style>
    </section>
  );
}
