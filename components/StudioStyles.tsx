"use client";

import { useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { EMPTY_STYLE, MOVES, PATTERN_NAMES, SLOTS, artistCss, cleanStyle, forgetArtistStyle, styleTheme, type SlotKey, type StyleSpec } from "../lib/artistStyle";
import { themeVars } from "../lib/themes";
import PixelPad from "./PixelPad";
import SendGift from "./SendGift";
import { WANTED } from "./StudioBots";

type Item = { id: string; name: string; mine: boolean; audience: string; wanted: string | null; note: string | null };
type Draft = { id: string; name: string; wanted: string; spec: StyleSpec };

export default function StudioStyles({ db }: { db: ReturnType<typeof createClient> }) {
  const [items, setItems] = useState<Item[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [slot, setSlot] = useState<SlotKey>("btn");
  const [extra, setExtra] = useState(-1);
  const [sending, setSending] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await db.rpc("tm_my_styles");
    if (error) setNote(error.message);
    setItems(((data ?? []) as Item[]).filter((item) => item.mine));
  }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const spec = draft?.spec ?? EMPTY_STYLE;
  const put = (part: Partial<StyleSpec>) => setDraft((now) => (now ? { ...now, spec: { ...now.spec, ...part } } : now));
  const setOne = (i: number, part: Partial<StyleSpec["extras"][number]>) => put({ extras: spec.extras.map((item, n) => (n === i ? { ...item, ...part } : item)) });

  async function edit(item: Item | null) {
    setNote(""); setExtra(-1); setSlot("btn");
    if (!item) { setDraft({ id: "", name: "", wanted: "", spec: EMPTY_STYLE }); return; }
    const { data, error } = await db.rpc("tm_style", { p_id: item.id });
    if (error) { setNote(error.message); return; }
    setDraft({ id: item.id, name: item.name, wanted: item.wanted ?? (item.audience === "person" ? "" : item.audience), spec: cleanStyle(data) });
  }
  async function save() {
    if (!draft) return;
    setBusy(true);
    const { data, error } = await db.rpc("tm_save_style", { p_id: draft.id || null, p_name: draft.name, p_spec: cleanStyle(draft.spec), p_wanted: draft.wanted || null });
    setBusy(false);
    if (error) { setNote(error.message); return; }
    forgetArtistStyle(String(data));
    setDraft(null);
    setNote("Zapisano. Styl włączysz w Ustawieniach, w zakładce Style.");
    window.dispatchEvent(new Event("trapmasters-styles-change"));
    await load();
  }
  async function remove(item: Item) {
    if (!window.confirm("Usunąć ten styl?")) return;
    const { error } = await db.rpc("tm_delete_style", { p_id: item.id });
    setNote(error ? error.message : "Styl usunięty.");
    window.dispatchEvent(new Event("trapmasters-styles-change"));
    await load();
  }

  if (!draft) return (
    <section className="grid gap-4">
      {note && <p role="status" className="tm-panel p-3">{note}</p>}
      <button type="button" className="tm-btn justify-self-start" onClick={() => void edit(null)}>+ Nowy styl</button>
      {items.map((item) => (
        <article key={item.id} className="tm-panel grid gap-3 p-4">
          <div className="flex flex-wrap items-center gap-3"><div className="min-w-0 flex-1"><strong data-noedit>{item.name}</strong><p className="text-sm text-white/60">{item.wanted ? "Czeka na zatwierdzenie" : WANTED.find(([key]) => key === (item.audience === "person" ? "" : item.audience))?.[1]}</p>
            {item.note && <p className="text-sm text-amber-200"><span>Odpowiedź administracji:</span> <span data-noedit>{item.note}</span></p>}</div>
            <button type="button" className="tm-ghost" onClick={() => setSending(sending === item.id ? "" : item.id)}>Wyślij</button>
            <button type="button" className="tm-ghost" onClick={() => void edit(item)}>Edytuj</button>
            <button type="button" className="tm-ghost" onClick={() => void remove(item)}>Usuń</button></div>
          {sending === item.id && <SendGift db={db} kind="style" item={item.id} />}
        </article>
      ))}
      {!items.length && <p className="tm-panel p-6 text-white/60">Nie masz jeszcze własnego stylu. Możesz narysować każdy przycisk i dodać swoje ozdoby.</p>}
    </section>
  );

  const [, name, w, h] = SLOTS.find(([key]) => key === slot)!;
  return (
    <div className="grid gap-5">
      {note && <p role="status" className="tm-panel p-3">{note}</p>}
      <style>{artistCss(spec, ".tm-style-preview")}</style>
      <section className="tm-style-preview relative grid gap-3 overflow-hidden rounded-xl border border-white/20 p-5" style={{ ...themeVars(styleTheme(spec), "dark"), backgroundColor: "var(--background)", backgroundImage: spec.wall ? undefined : "var(--pattern)" } as React.CSSProperties} aria-label="Podgląd stylu">
        <div className="tm-panel grid gap-3 p-5"><strong className="text-xl">Podgląd stylu</strong>
          <div className="flex flex-wrap items-center gap-2"><button type="button" className="tm-btn">Główny przycisk</button><button type="button" className="tm-ghost">Zwykły przycisk</button><button type="button" className="tm-chip">Mały przycisk</button><button type="button" className="tm-chip" aria-pressed="true">Wybrany</button></div>
          <input className="tm-input" aria-label="Pole do pisania" placeholder="Pole do pisania" /></div>
        {spec.extras.map((item, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={item.img} alt="" className="tm-extra !absolute" data-move={item.move} style={{ left: `${item.x}%`, top: `${item.y}%`, width: item.size / 2 }} />
        ))}
      </section>

      <section className="tm-panel grid gap-3 p-5 sm:grid-cols-2">
        <input className="tm-input sm:col-span-2" required minLength={2} maxLength={30} placeholder="Nazwa stylu" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
        <label className="grid gap-1 text-sm"><span>Główny kolor</span><input type="range" min={0} max={360} value={spec.h} style={{ accentColor: `hsl(${spec.h} ${spec.s}% 55%)` }} onChange={(e) => put({ h: Number(e.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span>Drugi kolor</span><input type="range" min={0} max={360} value={spec.h2} style={{ accentColor: `hsl(${spec.h2} 70% 55%)` }} onChange={(e) => put({ h2: Number(e.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span>Siła koloru</span><input type="range" min={0} max={100} value={spec.s} onChange={(e) => put({ s: Number(e.target.value) })} /></label>
        <label className="grid gap-1 text-sm"><span>Wzór tła</span><select className="tm-input" value={spec.pattern} onChange={(e) => put({ pattern: e.target.value })}>{PATTERN_NAMES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        <label className="flex items-center gap-2 text-sm"><input type="color" value={spec.text} onChange={(e) => put({ text: e.target.value })} /> <span>Kolor napisów na narysowanych przyciskach</span></label>
      </section>

      <section className="tm-panel grid gap-3 p-5">
        <h2 className="text-xl font-bold">Narysuj elementy</h2>
        <div className="flex flex-wrap gap-1">{SLOTS.map(([key, label]) => <button key={key} type="button" className="tm-chip" aria-pressed={slot === key} onClick={() => setSlot(key)}>{label}{spec[key] ? " ✓" : ""}</button>)}</div>
        <p className="text-sm text-white/60">Czego nie narysujesz, zostaje w kolorach Twojego stylu.</p>
        <PixelPad key={slot} w={w} h={h} value={spec[slot] ?? ""} onChange={(data) => put({ [slot]: data || undefined })} />
        <p className="sr-only">{name}</p>
      </section>

      <section className="tm-panel grid gap-3 p-5">
        <h2 className="text-xl font-bold">Własne dodatki</h2>
        <p className="text-sm text-white/60">Do 6 naklejek, które stoją na stronie. Nie zasłaniają przycisków.</p>
        <div className="flex flex-wrap gap-2">{spec.extras.map((item, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <button key={i} type="button" className="tm-chip" aria-pressed={extra === i} onClick={() => setExtra(i)}><img src={item.img} alt="Dodatek" className="h-10 w-10 object-contain [image-rendering:pixelated]" /></button>
        ))}
          {spec.extras.length < 6 && <button type="button" className="tm-ghost" onClick={() => setExtra(spec.extras.length)}>+ Dodatek</button>}</div>
        {extra >= 0 && <>
          <PixelPad key={`x${extra}`} w={32} h={32} value={spec.extras[extra]?.img ?? ""} onChange={(img) => { if (!img) { put({ extras: spec.extras.filter((_, n) => n !== extra) }); setExtra(-1); } else if (spec.extras[extra]) setOne(extra, { img }); else put({ extras: [...spec.extras, { img, x: 85, y: 60, size: 96, move: "float" }] }); }} />
          {spec.extras[extra] && <div className="grid gap-3 text-sm sm:grid-cols-2">
            <label className="grid gap-1"><span>Położenie w poziomie</span><input type="range" min={0} max={100} value={spec.extras[extra].x} onChange={(e) => setOne(extra, { x: Number(e.target.value) })} /></label>
            <label className="grid gap-1"><span>Położenie w pionie</span><input type="range" min={0} max={100} value={spec.extras[extra].y} onChange={(e) => setOne(extra, { y: Number(e.target.value) })} /></label>
            <label className="grid gap-1"><span>Wielkość</span><input type="range" min={24} max={320} value={spec.extras[extra].size} onChange={(e) => setOne(extra, { size: Number(e.target.value) })} /></label>
            <label className="grid gap-1"><span>Ruch</span><select className="tm-input" value={spec.extras[extra].move} onChange={(e) => setOne(extra, { move: e.target.value })}>{MOVES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
            <button type="button" className="tm-ghost justify-self-start" onClick={() => { put({ extras: spec.extras.filter((_, n) => n !== extra) }); setExtra(-1); }}>Usuń dodatek</button>
          </div>}
        </>}
      </section>

      <section className="tm-panel grid gap-3 p-5">
        <label className="grid gap-1"><span className="font-bold">Kto może używać stylu</span><select className="tm-input" value={draft.wanted} onChange={(e) => setDraft({ ...draft, wanted: e.target.value })}>{WANTED.filter(([key]) => key !== "many").map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        {draft.wanted && <p className="text-sm text-white/60">To zatwierdza administracja. Do tego czasu styl działa tylko u Ciebie i u osób, którym go wyślesz.</p>}
        <div className="flex gap-2"><button type="button" className="tm-btn" disabled={busy || draft.name.trim().length < 2} onClick={() => void save()}>Zapisz styl</button><button type="button" className="tm-ghost" onClick={() => setDraft(null)}>Anuluj</button></div>
      </section>
    </div>
  );
}
