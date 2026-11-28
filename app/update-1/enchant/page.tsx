"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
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
  const [busyTier, setBusyTier] = useState<Tier | null>(null);
  const [reveal, setReveal] = useState<DrawResult | null>(null);
  const [message, setMessage] = useState("");

  async function refresh() {
    const { data: auth } = await db.auth.getUser();
    if (!auth.user) { setUserId(""); return; }
    setUserId(auth.user.id);
    const [{ data: points }, { data: items }] = await Promise.all([
      db.from("daily_points").select("balance").eq("user_id", auth.user.id).maybeSingle(),
      db.from("tm_user_enchants").select("quantity").eq("user_id", auth.user.id),
    ]);
    setBalance(points?.balance ?? 0);
    setOwned((items ?? []).reduce((sum: number, item: { quantity: number }) => sum + item.quantity, 0));
  }

  useEffect(() => { void refresh(); }, []);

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
  return (
    <main className="enchant-page relative min-h-screen overflow-hidden px-4 py-8 text-white sm:px-7">
      <div className="enchant-backdrop" />
      <div className="relative z-10 mx-auto max-w-6xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#11131c]/85 p-4 shadow-2xl backdrop-blur-xl">
          <div className="flex items-center gap-4">
            <img src="/trapmasters-wordmark.webp" alt="TrapMasters" className="h-10 w-auto max-w-[190px] object-contain" />
            <span className="hidden h-9 w-px bg-white/15 sm:block" />
            <div><p className="text-[10px] font-black tracking-[.32em] text-violet-300">TRAPMASTERS</p><p className="text-sm font-bold">MAGIC FORGE</p></div>
          </div>
          <nav className="flex flex-wrap gap-2 text-sm">
            <Link href="/update-1/daily" className="rounded-lg border border-white/10 px-3 py-2 hover:bg-white/10">Daily</Link>
            <Link href="/update-1/trade" className="rounded-lg border border-violet-300/30 bg-violet-500/10 px-3 py-2 text-violet-100 hover:bg-violet-500/20">Giełda enchantów</Link>
          </nav>
        </header>

        <section className="mb-6 grid gap-4 md:grid-cols-[1.3fr_.7fr]">
          <div className="rounded-3xl border border-violet-300/20 bg-gradient-to-br from-[#21163d]/95 via-[#151727]/95 to-[#10121b]/95 p-6 shadow-2xl">
            <p className="text-xs font-black tracking-[.3em] text-violet-300">STÓŁ ZAKLINANIA</p>
            <h1 className="mt-2 text-3xl font-black sm:text-4xl">Zaklnij swój ekwipunek</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-white/65">Wybierz poziom zaklinania, zapłać Daily Points i odkryj enchant, który trafi prosto do Twojego ekwipunku.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <article className="rounded-2xl border border-amber-300/20 bg-[#17150f]/90 p-5"><p className="text-xs text-white/55">Daily Points</p><p className="mt-2 text-3xl font-black text-amber-200">{balance.toLocaleString("pl-PL")}</p></article>
            <article className="rounded-2xl border border-violet-300/20 bg-[#171321]/90 p-5"><p className="text-xs text-white/55">Ekwipunek</p><p className="mt-2 text-3xl font-black text-violet-200">{owned}/8</p><div className="mt-3 h-2 overflow-hidden rounded-full bg-black/50"><div className="h-full rounded-full bg-violet-400 transition-all" style={{ width: Math.min(100, owned / 8 * 100) + "%" }} /></div></article>
          </div>
        </section>

        {message && <p role="status" className="mb-5 rounded-xl border border-amber-300/20 bg-amber-500/10 p-4 text-sm text-amber-100">{message}</p>}
        {!userId && <p className="mb-5 rounded-xl border border-amber-300/20 bg-amber-500/10 p-4 text-sm text-amber-100">Zaloguj się, aby korzystać ze stołu zaklinania.</p>}

        <section className="mb-6 grid gap-4 lg:grid-cols-[.95fr_1.05fr]">
          <div className="rounded-3xl border border-[#716b80] bg-[#24212b] p-3 shadow-[0_20px_70px_rgba(0,0,0,.5)]">
            <div className="flex items-center justify-between border-b border-white/10 px-3 pb-3"><h2 className="font-black tracking-wide">STÓŁ ZAKLINANIA</h2><span className="text-xs text-violet-200">GUI · 1.0</span></div>
            <div className="minecraft-panel mt-3 p-4 sm:p-5">
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <div className="inventory-slot"><span className="text-4xl">📘</span><small>Księga</small></div>
                <div className="text-3xl font-black text-violet-200">＋</div>
                <div className="inventory-slot"><span className="text-4xl">✨</span><small>Energia</small></div>
              </div>
              <div className="my-4 flex items-center justify-center"><span className="h-px flex-1 bg-black/25" /><span className="px-3 text-[10px] font-black tracking-[.25em] text-[#ded6ec]">WYBIERZ PAKIET</span><span className="h-px flex-1 bg-black/25" /></div>
              <div className="grid grid-cols-3 gap-2">
                {tiers.map(tier => <div key={tier.id} className={"price-slot " + (tier.id === "best" ? "best-slot" : tier.id === "medium" ? "medium-slot" : "")}><span className="text-lg">{"basic"===tier.id?"🟩":tier.id==="medium"?"🟪":"🟨"}</span><strong>{tier.cost}</strong><small>DP</small></div>)}
              </div>
              <p className="mt-4 text-center text-xs text-[#e7e0f0]/65">Wynik zostanie dodany automatycznie do ekwipunku.</p>
            </div>
          </div>

          <div className="relative flex min-h-[310px] flex-col items-center justify-center overflow-hidden rounded-3xl border border-violet-300/20 bg-[#0c0d18] p-6 text-center shadow-2xl">
            {busyTier ? (
              <div className={"magic-stage " + busyTier}>
                <div className="magic-aura" /><div className="magic-ring ring-one" /><div className="magic-ring ring-two" /><div className="magic-ring ring-three" />
                <span className="magic-rune rune-one">✦</span><span className="magic-rune rune-two">ᛟ</span><span className="magic-rune rune-three">✧</span><span className="magic-rune rune-four">ᚱ</span>
                <div className="magic-book">📖</div>
                <p className="magic-caption">{busyTier==="basic"?"Ładowanie run…":busyTier==="medium"?"Łączenie starożytnych run…":"Przebudzenie mocy TrapMasters…"}</p>
              </div>
            ) : reveal ? (
              <div className="reveal-card">
                <div className="text-xs font-black tracking-[.35em] text-emerald-300">ZAKLINANIE ZAKOŃCZONE</div>
                <div className="mt-5 text-7xl">{icons[reveal.enchant_code] ?? "✨"}</div>
                <h2 className="mt-4 text-3xl font-black">{enchantNames[reveal.enchant_code] ?? reveal.enchant_code}</h2>
                <p className="mt-2 text-lg font-bold text-violet-200">{reveal.enchant_level ? "Poziom " + roman(reveal.enchant_level) : "Enchant specjalny · bez poziomu"}</p>
                <p className="mt-3 text-sm text-white/55">Enchant dodany do Twojego ekwipunku.</p>
                <button onClick={() => setReveal(null)} className="mt-6 rounded-xl border border-white/15 bg-white/10 px-5 py-3 text-sm font-bold hover:bg-white/15">Zamknij</button>
              </div>
            ) : (
              <div className="max-w-sm">
                <div className="mx-auto grid h-24 w-24 place-items-center rounded-3xl border border-violet-300/20 bg-violet-500/10 text-5xl shadow-[0_0_50px_rgba(139,92,246,.2)]">📖</div>
                <h2 className="mt-5 text-xl font-black">Twoja księga czeka</h2>
                <p className="mt-2 text-sm leading-6 text-white/55">Wybierz jeden z pakietów po lewej stronie. Im lepszy pakiet, tym szersza pula poziomów i bardziej rozbudowana animacja.</p>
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

        <p className="mt-6 text-center text-xs leading-5 text-white/40">W obrębie wybranego pakietu każda dostępna kombinacja enchantu i poziomu ma równą szansę. Enchanty bez poziomów (TrapMaster i Kapibarątko) mogą wypaść w każdym pakiecie. Limit ekwipunku: 8 sztuk.</p>
      </div>
      <style jsx>{`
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
        .reveal-card{animation:reveal .55s cubic-bezier(.2,.8,.2,1) both}
        @keyframes spin{to{transform:rotate(360deg)}}@keyframes orbit{to{transform:rotate(360deg) translateX(12px) rotate(-360deg)}}@keyframes aura{to{transform:scale(1.35);opacity:.65}}@keyframes float{to{transform:translateY(-13px) rotate(4deg)}}@keyframes reveal{from{opacity:0;transform:scale(.75) translateY(15px);filter:blur(8px)}to{opacity:1;transform:scale(1);filter:blur(0)}}
        @media(prefers-reduced-motion:reduce){.magic-stage *,.reveal-card{animation-duration:.01ms!important;animation-iteration-count:1!important;transition:none!important}}
      `}</style>
    </main>
  );
}
