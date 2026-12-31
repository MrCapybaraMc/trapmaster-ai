"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { SOCIALS, skinTexture, socialUrl } from "../lib/socials";
import SkinHead from "./SkinHead";

export type Designer = { id: string; mc: string; bio: string; socials: Record<string, string>; traps: number };
const DISCORD = "https://discord.gg/YPbJNKRJZp";
const EMPTY = { id: "", mc: "", bio: "", socials: {} as Record<string, string> };

// People whose traps are here although they never built for this site.
export default function TrapDesigners({ db, manager }: { db: ReturnType<typeof createClient>; manager: boolean }) {
  const [list, setList] = useState<Designer[]>([]);
  const [draft, setDraft] = useState<typeof EMPTY | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState("");
  const wanted = search.trim().toLowerCase();
  const shown = list.filter((d) => `${d.mc} ${d.bio}`.toLowerCase().includes(wanted));

  const load = useCallback(async () => { const { data } = await db.rpc("tm_designer_directory"); setList((data ?? []) as Designer[]); }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    for (const s of SOCIALS) {
      const value = (draft.socials[s.key] ?? "").trim();
      if (value && !socialUrl(value, s.hosts)) { setNote(`${s.label}: wklej pełny link zaczynający się od https://`); return; }
    }
    setBusy(true);
    const { error } = await db.rpc("tm_save_designer", { p_id: draft.id || null, p_mc: draft.mc, p_bio: draft.bio, p_socials: draft.socials });
    setBusy(false);
    setNote(error ? error.message : "Trap Designer zapisany.");
    if (!error) { setDraft(null); await load(); }
  }
  async function remove(d: Designer) {
    if (!window.confirm("Usunąć tę osobę z Trap Designers? Jej trapy zostaną na stronie.")) return;
    const { error } = await db.rpc("tm_delete_designer", { p_id: d.id });
    setNote(error ? error.message : "Usunięto z Trap Designers.");
    if (!error) await load();
  }

  return (
    <section id="designers">
      <h1 className="tm-legend-title text-center text-4xl font-black md:text-6xl">TRAP DESIGNERS</h1>
      <p className="mx-auto mt-4 max-w-2xl text-center text-white/70">Większość tych osób nie robiła trapów oficjalnie dla TrapMasters, ale ich trapy są na tej stronie. Podpisujemy je, żeby było wiadomo, czyj to pomysł.</p>
      {manager && !draft && <div className="mt-5 text-center"><button type="button" className="tm-btn" onClick={() => { setNote(""); setDraft(EMPTY); }}>+ Dodaj Trap Designera</button></div>}
      {note && <p role="status" className="tm-panel mt-5 p-3">{note}</p>}
      {manager && draft && (
        <form onSubmit={(e) => void save(e)} className="tm-panel mt-6 grid gap-3 p-6 md:grid-cols-2">
          <h3 className="text-xl font-black md:col-span-2">{draft.id ? "Zmień Trap Designera" : "Nowy Trap Designer"}</h3>
          <input className="tm-input" required minLength={3} maxLength={16} pattern="[A-Za-z0-9_]+" placeholder="Nick Minecraft" value={draft.mc} onChange={(e) => setDraft({ ...draft, mc: e.target.value })} />
          {["discord", ...SOCIALS.map((s) => s.key)].map((key) => {
            const s = SOCIALS.find((one) => one.key === key);
            return <input key={key} className="tm-input" type={s ? "url" : "text"} maxLength={s ? 200 : 60} placeholder={s ? `${s.icon} ${s.label} (https://…)` : "Discord"} value={draft.socials[key] ?? ""} onChange={(e) => setDraft({ ...draft, socials: { ...draft.socials, [key]: e.target.value } })} />;
          })}
          <textarea className="tm-input md:col-span-2" rows={3} maxLength={500} placeholder="Opis (nieobowiązkowy)" value={draft.bio} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
          <div className="flex gap-2"><button className="tm-btn" disabled={busy}>Zapisz</button><button type="button" className="tm-ghost" onClick={() => setDraft(null)}>Anuluj</button></div>
        </form>
      )}
      <input type="search" className="tm-input mx-auto mt-8 !block max-w-md" maxLength={40} aria-label="Szukaj Trap Designera" placeholder="Szukaj Trap Designera" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {shown.map((d) => (
          <article key={d.id} className="tm-panel tm-lift @container p-5 text-center">
            <div className="flex h-44 items-center justify-center"><SkinHead skin={skinTexture(d.mc)!} label={`Główka skina ${d.mc}`} /></div>
            <h3 data-noedit className="break-words font-black" style={{ fontSize: `min(1.5rem, ${Math.floor(125 / d.mc.length)}cqw)` }}>{d.mc}</h3>
            {d.bio && <p className="mt-3 whitespace-pre-wrap text-sm text-white/80">{d.bio}</p>}
            <p className="mt-3 text-sm font-bold text-red-300">Trapów: {d.traps}</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
              {d.socials?.discord && <span data-noedit className="tm-chip">Discord: {d.socials.discord}</span>}
              {SOCIALS.map((s) => { const url = socialUrl(d.socials?.[s.key], s.hosts); return url && <a key={s.key} className="tm-chip" href={url} target="_blank" rel="noreferrer nofollow">{s.icon} {s.label}</a>; })}
            </div>
            {manager && <div className="mt-4 flex justify-center gap-2 text-sm"><button type="button" className="tm-ghost" onClick={() => { setNote(""); setDraft({ id: d.id, mc: d.mc, bio: d.bio, socials: d.socials ?? {} }); }}>Edytuj</button><button type="button" className="tm-ghost" onClick={() => void remove(d)}>Usuń</button></div>}
          </article>
        ))}
        {!shown.length && <p className="tm-panel p-8 text-center text-white/60 sm:col-span-2 lg:col-span-4">{list.length ? "Nikogo nie znaleziono." : "Jeszcze nikogo tu nie ma."}</p>}
      </div>
      <div className="tm-panel mt-8 grid justify-items-start gap-3 border-l-4 !border-l-amber-400 p-6">
        <h3 className="text-xl font-black">Nie chcesz swoich trapów na tej stronie?</h3>
        <p className="text-white/80">Otwórz ticket na naszym Discordzie. Napisz, które to trapy, i pokaż dowód, że są Twoje. Administracja musi je wtedy usunąć.</p>
        <a href={DISCORD} target="_blank" rel="noreferrer" className="tm-btn">Otwórz ticket na Discordzie</a>
      </div>
    </section>
  );
}
