"use client";

import { useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";

type Stats = Record<string, number> & { pages: Record<string, number>; days: { day: string; visits: number }[] };
export const PAGES = ["/", "/update-1", "/trapmaster-ai", "/update-1/creators", "/update-1/designers", "/update-1/stats", "/update-1/opinions", "/update-1/community", "/update-1/partners", "/update-1/chat", "/update-1/account", "/update-1/admin", "/capybarasmp", "/account", "/login", "/register", "/reset-password", "/forum", "/ogloszenia", "/aktualizacje", "/admin", "/owner"];
const TILES = [
  ["visits", "Odwiedziny"], ["visits_today", "Odwiedziny dzisiaj"], ["visits_7d", "Odwiedziny (7 dni)"], ["page_views", "Wyświetlenia stron"],
  ["downloads", "Pobrania trapów"], ["downloads_7d", "Pobrania (7 dni)"], ["traps", "Opublikowane trapy"], ["accounts", "Liczba kont"],
  ["new_accounts_7d", "Nowe konta (7 dni)"], ["active_hours", "Godziny spędzone na stronie"], ["reviews", "Opinie i oceny"], ["bot_messages", "Wiadomości do Zapadka"], ["ttt_games", "Gry w kółko i krzyżyk"],
] as const;

// Staff only: the database refuses the numbers to everybody else.
export default function SiteStats({ db }: { db: ReturnType<typeof createClient> }) {
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    void db.rpc("tm_admin_site_stats").then(({ data, error: failed }) => { if (failed) setError(failed.message); else setStats(data as Stats); });
  }, [db]);

  if (error) return <p role="alert" className="tm-panel p-4">{error}</p>;
  if (!stats) return <p>Ładowanie...</p>;
  const days = stats.days ?? [];
  const top = Math.max(1, ...days.map((d) => d.visits));
  const pages = PAGES.map((path) => [path, stats.pages[path] ?? 0] as const).sort((a, b) => b[1] - a[1]);
  const topPage = Math.max(1, ...pages.map(([, n]) => n));
  return (
    <section className="grid gap-5">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <article className="tm-panel p-4"><p className="text-sm text-white/60">Liczba podstron</p><p className="mt-1 text-3xl font-black">{PAGES.length}</p></article>
        {TILES.map(([key, label]) => <article key={key} className="tm-panel p-4"><p className="text-sm text-white/60">{label}</p><p className="mt-1 text-3xl font-black tabular-nums">{Number(stats[key] ?? 0).toLocaleString()}</p></article>)}
      </div>
      <article className="tm-panel p-5">
        <h2 className="mb-4 text-lg font-bold">Odwiedziny z ostatnich 14 dni</h2>
        <div className="flex h-44 items-end gap-1.5">
          {days.map((d) => (
            <div key={d.day} className="flex h-full min-w-0 flex-1 flex-col justify-end text-center text-[11px]" title={`${d.day}: ${d.visits}`}>
              <span className="tabular-nums">{d.visits || ""}</span>
              <span className="rounded-t bg-red-500" style={{ height: `${(d.visits / top) * 75}%`, minHeight: d.visits ? 3 : 1 }} />
              <span className="mt-1 text-white/60">{d.day.slice(8)}.{d.day.slice(5, 7)}</span>
            </div>
          ))}
        </div>
      </article>
      <article className="tm-panel p-5">
        <h2 className="mb-4 text-lg font-bold">Podstrony i ich wyświetlenia</h2>
        <ul data-noedit className="grid gap-1.5 text-sm">
          {pages.map(([path, n]) => <li key={path} className="grid grid-cols-[11rem_1fr_3.5rem] items-center gap-3"><span className="truncate">{path}</span><span className="h-2.5 rounded bg-black/40"><span className="block h-full rounded bg-red-500" style={{ width: `${(n / topPage) * 100}%` }} /></span><strong className="text-right tabular-nums">{n}</strong></li>)}
        </ul>
        <p className="mt-4 text-xs text-white/60">Odwiedziny liczą się od włączenia tego licznika.</p>
      </article>
    </section>
  );
}
