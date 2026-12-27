"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import { skinHead } from "@/lib/socials";
import { createClient } from "@/lib/supabase/client";

type Row = { name: string; mc: string | null; value: number; n: number | null };
type Unit = "count" | "time" | "score" | "points" | "rounds";
const GROUPS: [string, [string, string, Unit][]][] = [
  ["Gracze", [["p_downloads", "Najwięcej pobranych trapów", "count"], ["p_time", "Najwięcej czasu na stronie", "time"], ["p_bot", "Najwięcej wiadomości do Zapadka", "count"]]],
  ["Gry", [["p_ttt", "Kółko i krzyżyk: najwięcej punktów", "points"], ["p_four", "Cztery w rzędzie: najwięcej punktów", "points"], ["p_lamps", "Lampy redstone: najdłuższa seria", "rounds"]]],
  ["Trapy", [["t_best", "Najlepiej oceniane", "score"], ["t_rated", "Najczęściej oceniane", "count"], ["t_downloads", "Najczęściej pobierane", "count"], ["t_searched", "Najczęściej wyszukiwane", "count"]]],
  ["Trap Creators", [["c_traps", "Najwięcej wstawionych trapów", "count"], ["c_downloads", "Najwięcej pobrań", "count"], ["c_best", "Najlepsze opinie o twórcy", "score"], ["c_trap_best", "Najlepiej oceniane trapy twórcy", "score"]]],
  ["Twórcy z otwartej biblioteki", [["o_downloads", "Najwięcej pobrań", "count"], ["o_best", "Najlepsze oceny", "score"], ["o_rated", "Najwięcej ocen", "count"], ["o_likes", "Najwięcej polubień", "count"], ["o_traps", "Najwięcej dodanych trapów", "count"]]],
  ["Artyści", [["a_sent", "Najwięcej wysłanych prezentów", "count"], ["a_worn", "Najwięcej przyjętych prezentów", "count"], ["a_published", "Najwięcej opublikowanych prac", "count"], ["a_private", "Najwięcej prywatnych prac", "count"], ["a_styles", "Najwięcej opublikowanych stylów", "count"]]],
];
const TOTALS = [["total_accounts", "Liczba kont"], ["site_visits", "Łączna liczba odwiedzin"], ["total_downloads", "Łączna liczba pobrań schematów"], ["traps", "Opublikowane trapy"]];

function show(row: Row, unit: Unit) {
  if (unit === "time") { const minutes = Math.floor(row.value / 60); return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} h ${minutes % 60} min`; }
  if (unit === "score") return `${Number(row.value).toFixed(1)}/10 (${row.n})`;
  if (unit === "points") return `${row.value} (${row.n} W)`;
  if (unit === "rounds") return String(row.value);
  return String(row.value);
}

export default function RankingsPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [boards, setBoards] = useState<Record<string, Row[]> | null>(null);
  const [totals, setTotals] = useState<Record<string, unknown>>({});
  const [group, setGroup] = useState(0);
  const [message, setMessage] = useState("");

  useEffect(() => {
    void Promise.all([db.rpc("tm_rankings"), db.rpc("tm_public_stats", {}), db.rpc("tm_game_rankings"), db.rpc("tm_community_rankings")]).then(([ranks, stats, games, community]) => {
      if (ranks.error) setMessage(ranks.error.message);
      // The old board of wins never shows up in place of the points.
      setBoards({ ...(ranks.data ?? {}), p_ttt: [], ...(games.data ?? {}), ...(community.data ?? {}) } as Record<string, Row[]>);
      setTotals((stats.data ?? {}) as Record<string, unknown>);
    });
  }, [db]);

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <TopBar active="/update-1/stats" />
        <h1 className="text-4xl font-black">Rankingi</h1>
        <p className="mb-6 mt-2 text-white/70">Kto łapie najwięcej, co łapie najlepiej i kto to zbudował.</p>
        {message && <p role="alert" className="tm-panel mb-4 p-3">{message}</p>}
        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {TOTALS.map(([key, label]) => <article key={key} className="tm-panel p-4"><p className="text-sm text-white/60">{label}</p><p className="mt-1 text-3xl font-black">{String(totals[key] ?? "–")}</p></article>)}
        </section>
        <div className="mb-5 flex flex-wrap gap-2">
          {GROUPS.map(([name], i) => <button key={name} type="button" className="tm-chip" aria-pressed={group === i} onClick={() => setGroup(i)}>{name}</button>)}
        </div>
        <section className="grid gap-5 md:grid-cols-2">
          {GROUPS[group][1].map(([key, label, unit]) => {
            const rows = boards?.[key] ?? [];
            return (
              <article key={key} className="tm-panel p-5">
                <h2 className="mb-4 text-lg font-bold">{label}</h2>
                <ol className="grid gap-2">
                  {rows.map((row, i) => {
                    const face = skinHead(row.mc, 48);
                    return (
                      <li key={i} className={`flex items-center gap-3 rounded-lg px-3 py-2 ${i === 0 ? "bg-red-800/40" : "bg-black/30"}`}>
                        <strong className="w-6 text-right tabular-nums">{i + 1}</strong>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {face ? <img src={face} alt="" loading="lazy" className="h-7 w-7 [image-rendering:pixelated]" /> : <span className="h-7 w-7 rounded-sm bg-red-900" />}
                        <span data-noedit className="min-w-0 flex-1 truncate">{row.name}</span>
                        <strong data-noedit className="tabular-nums">{show(row, unit)}</strong>
                      </li>
                    );
                  })}
                </ol>
                {boards && !rows.length && <p className="text-sm text-white/60">Nikogo tu jeszcze nie ma. Pierwsze miejsce czeka.</p>}
              </article>
            );
          })}
        </section>
        <p className="mt-6 text-sm text-white/60">Ranking najlepszych ocen bierze pod uwagę liczbę głosów, więc jedna dziesiątka nie wystarczy. W kółko i krzyżyk wygrana daje 1, 2 albo 5 punktów, zależnie od poziomu. Czas liczy się tylko, gdy karta jest otwarta na ekranie.</p>
      </div>
    </main>
  );
}
