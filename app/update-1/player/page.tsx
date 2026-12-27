"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import AccountStats, { type Stat } from "@/components/AccountStats";
import TopBar from "@/components/TopBar";
import { bannerStyle } from "@/lib/banners";
import { createClient } from "@/lib/supabase/client";

type Player = { nick: string; mc: string | null; avatar: string | null; banner: string | null; colour: string | null; bio: string | null; public: boolean; mine: boolean; roles: string[]; stats: Stat[] | null };
const RANKS: Record<string, string> = { owner: "Owner", headadmin: "HeadAdmin", admin: "Admin", trapcreator: "Trap Creator", artist: "Artysta" };

export default function PlayerPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [nick, setNick] = useState("");
  const [player, setPlayer] = useState<Player | null | undefined>(undefined);
  const [note, setNote] = useState("");

  const find = useCallback(async (name: string) => {
    const { data, error } = await db.rpc("tm_account_stats", { p_nick: name });
    setNote(error ? error.message : "");
    setPlayer((data ?? null) as Player | null);
  }, [db]);
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("nick") ?? "";
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (wanted) { setNick(wanted); void find(wanted); }
  }, [find]);

  function search(event: FormEvent) {
    event.preventDefault();
    window.history.replaceState(null, "", `?${new URLSearchParams({ nick: nick.trim() })}`);
    void find(nick);
  }

  const face = player?.avatar ?? (player?.mc && /^[A-Za-z0-9_]{3,16}$/.test(player.mc) ? `https://mc-heads.net/avatar/${player.mc}/96` : "/skins/zenek.png");
  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <TopBar active="/update-1/player" />
        <h1 className="text-4xl font-black">Profile graczy</h1>
        <p className="mb-6 mt-2 text-white/70">Wpisz nick, żeby zobaczyć czyjś profil. Statystyki widać, gdy ta osoba je udostępni.</p>
        <form onSubmit={search} className="tm-panel mb-6 flex gap-2 p-4"><input className="tm-input" required maxLength={32} placeholder="Nick osoby na stronie" value={nick} onChange={(e) => setNick(e.target.value)} /><button className="tm-btn">Szukaj</button></form>
        {note && <p role="alert" className="tm-panel mb-4 p-3">{note}</p>}
        {player === null && !note && <p className="tm-panel p-6">Nie znaleziono konta o takim nicku.</p>}
        {player && <section className="tm-panel overflow-hidden">
          <div className="aspect-[4/1] max-h-56 w-full" style={bannerStyle(player.colour, player.banner)} />
          <div className="grid gap-4 p-5">
            <div className="flex flex-wrap items-end gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={face} alt="" className="-mt-16 h-24 w-24 rounded-2xl border-4 border-red-600 bg-black object-cover" />
              <h2 data-noedit className="text-3xl font-black">{player.nick}</h2>
              <p className="flex flex-wrap gap-1">{player.roles.filter((role) => RANKS[role]).map((role) => <span key={role} className="tm-chip">{RANKS[role]}</span>)}</p>
            </div>
            {player.bio && <p data-noedit className="whitespace-pre-wrap text-white/80">{player.bio}</p>}
            {player.stats ? <AccountStats stats={player.stats} /> : <p className="text-white/60">Ta osoba nie udostępnia statystyk.</p>}
          </div>
        </section>}
      </div>
    </main>
  );
}
