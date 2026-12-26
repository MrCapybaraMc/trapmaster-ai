"use client";

import { useCallback, useEffect, useState } from "react";
import { GAME_FILES, findGameTextures } from "../lib/gameTextures";
import type { createClient } from "../lib/supabase/client";

const NAMES: Record<string, string> = { diamond: "diamentowa zbroja", diamond_legs: "diamentowe nogawki", netherite: "netherytowa zbroja", netherite_legs: "netherytowe nogawki", totem: "totem" };

// The Owner points at the game file on their own computer.
export default function AdminTextures({ db }: { db: ReturnType<typeof createClient> }) {
  const [rows, setRows] = useState<{ key: string; data: string }[]>([]);
  const [message, setMessage] = useState("");
  const load = useCallback(async () => { const { data } = await db.from("tm_game_textures").select("key,data"); setRows((data ?? []) as { key: string; data: string }[]); }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function add(files: File[]) {
    if (!files.length) return;
    setMessage("Czytam plik…");
    try {
      const found = await findGameTextures(files);
      if (!found.length) { setMessage("W tym pliku nie ma tekstur zbroi ani totemu."); return; }
      const { error } = await db.from("tm_game_textures").upsert(found);
      setMessage(error ? error.message : `Wczytano: ${found.map((f) => NAMES[f.key]).join(", ")}.`);
      await load();
    } catch { setMessage("Nie udało się odczytać pliku."); }
  }
  async function clear() {
    if (!window.confirm("Usunąć tekstury i wrócić do rysunków strony?")) return;
    const { error } = await db.from("tm_game_textures").delete().in("key", Object.keys(GAME_FILES));
    setMessage(error ? error.message : "Usunięto tekstury.");
    await load();
  }

  return (
    <div className="grid gap-3 rounded-lg bg-white/5 p-5">
      <h2 className="text-lg font-bold">Zbroja i totem z gry</h2>
      <p className="text-sm text-white/70">Wybierz plik swojego Minecrafta (.jar) albo texture pack (.zip). Strona weźmie z niego tylko zbroję i totem.</p>
      <p className="text-sm text-white/70">Plik gry leży w: <code data-noedit>%APPDATA%\.minecraft\versions</code>, w folderze z numerem wersji.</p>
      {!!rows.length && <div className="flex flex-wrap items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {rows.map((r) => <img key={r.key} src={r.data} alt={NAMES[r.key]} title={NAMES[r.key]} className="h-16 [image-rendering:pixelated]" />)}
      </div>}
      <div className="flex flex-wrap gap-2">
        <label className="tm-btn cursor-pointer">Wybierz plik<input type="file" multiple accept=".jar,.zip,.png" className="sr-only" onChange={(e) => { void add([...(e.target.files ?? [])]); e.target.value = ""; }} /></label>
        {!!rows.length && <button type="button" className="tm-ghost" onClick={() => void clear()}>Usuń tekstury</button>}
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
