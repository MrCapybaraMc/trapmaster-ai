"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { readFile } from "../lib/gameTextures";
import { pickPicture } from "../lib/pictures";
import { GHOST_MOODS, drawGhost, type GhostMood } from "../lib/ghost";
import { TRAITS, flavour, ownAnswer, ownLine, traitsOf, type Behaviour, type Place, type SayKey } from "../lib/botBehaviour";
import BotFace from "./BotFace";
import PixelPad from "./PixelPad";
import SendGift from "./SendGift";

type Bot = { id: string; name: string; description: string; picture: string | null; behaviour: Behaviour; place: Place; audience: string; wanted: string | null; max: number; note: string; slots: string[] };
type Draft = { id: string; name: string; description: string; picture: string; behaviour: Behaviour; place: Place; wanted: string };
const EMPTY: Draft = { id: "", name: "", description: "", picture: "", behaviour: {}, place: { stand: false, x: 80, y: 70, size: 90 }, wanted: "" };
export const WANTED: [string, string][] = [["", "Tylko ja i najwyżej 2 osoby"], ["many", "Więcej osób (do 25)"], ["creators", "Wszyscy Trap Creators"], ["artists", "Wszyscy Artyści"], ["staff", "Cała administracja"], ["everyone", "Każdy na stronie"]];
const SLOTS: [string, string][] = [["think", "Myśli"], ["talk", "Mówi"], ["write", "Ktoś do niego pisze"], ["win", "Wygrywa"], ["lose", "Przegrywa"], ["ttt", "Kółko i krzyżyk"], ["four", "Cztery w rzędzie"], ["lamps", "Lampy redstone"]];
const SAYS: [SayKey, string][] = [["hello", "Gdy się wita"], ["recommend", "Gdy poleca trapy"], ["strategy", "Gdy radzi taktykę"], ["unknown", "Gdy czegoś nie wie"], ["win", "Gdy gracz wygra"], ["lose", "Gdy bot wygra"], ["draw", "Gdy jest remis"]];
type Found = { title: string; text: string; url: string };

export default function StudioBots({ db }: { db: ReturnType<typeof createClient> }) {
  const [bots, setBots] = useState<Bot[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  // Only the changed pictures are sent; "" means that the picture was taken away.
  const [media, setMedia] = useState<Record<string, string>>({});
  const [changed, setChanged] = useState<string[]>([]);
  const [drawing, setDrawing] = useState("");
  const [found, setFound] = useState<Found[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState("");
  const [question, setQuestion] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await db.rpc("tm_studio_bots");
    if (error) setNote(error.message);
    setBots((data ?? []) as Bot[]);
  }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const put = (part: Partial<Draft>) => setDraft((now) => (now ? { ...now, ...part } : now));
  const act = (part: Partial<Behaviour>) => setDraft((now) => (now ? { ...now, behaviour: { ...now.behaviour, ...part } } : now));
  const slot = (key: string, data: string) => { setMedia((all) => ({ ...all, [key]: data })); setChanged((list) => [...new Set([...list, key])]); };

  async function open(bot: Bot | null) {
    setNote(""); setFound(null); setDrawing(""); setChanged([]); setMedia({}); setSending("");
    setDraft(bot ? { id: bot.id, name: bot.name, description: bot.description, picture: bot.picture ?? "", behaviour: bot.behaviour ?? {}, place: { ...EMPTY.place, ...bot.place }, wanted: bot.wanted ?? (bot.audience !== "person" ? bot.audience : bot.max > 2 ? "many" : "") } : EMPTY);
    if (bot?.slots.length) { const { data } = await db.rpc("tm_bot_media", { p_id: bot.id }); setMedia((data ?? {}) as Record<string, string>); }
  }

  async function pick(key: string, file: File | undefined) {
    if (!file) return;
    try {
      let data = "";
      if (key === "music") {
        if (!/^audio\//.test(file.type) || file.size > 2000000) throw new Error("Muzyka może mieć najwyżej 2 MB.");
        data = await readFile(file);
      } else data = await pickPicture(file);
      if (key === "picture") put({ picture: data }); else slot(key, data);
      setNote("");
    } catch (error) { setNote(/GIF|Muzyka/.test((error as Error).message) ? (error as Error).message : "Nie udało się wczytać pliku."); }
  }

  async function lookUp() {
    if (!draft || draft.name.trim().length < 2) { setNote("Najpierw wpisz nazwę."); return; }
    setBusy(true);
    const polish = localStorage.getItem("trapmasters-language") === "pl";
    const response = await fetch(`/lookup?${new URLSearchParams({ q: draft.name.trim(), lang: polish ? "pl" : "en" })}`).catch(() => null);
    setBusy(false);
    setFound(response?.ok ? (await response.json()) as Found[] : []);
    setNote("");
  }

  // Draws the ghost and all its moods from the name and the description.
  function ghost(about = draft?.behaviour.about ?? "") {
    if (!draft) return;
    put({ picture: drawGhost(draft.name, about, "idle") });
    GHOST_MOODS.filter((mood): mood is Exclude<GhostMood, "idle"> => mood !== "idle").forEach((mood) => slot(mood, drawGhost(draft.name, about, mood)));
  }
  function take(page: Found) {
    if (!draft) return;
    const about = [page.text.slice(0, 500), draft.behaviour.about].filter(Boolean).join("\n").slice(0, 1000);
    put({ description: draft.description || `${draft.name}: ${page.text}`.slice(0, 290), behaviour: { ...draft.behaviour, about, source: page.url.slice(0, 200) } });
    ghost(about);
    setFound(null);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setBusy(true);
    const behaviour: Behaviour = { ...draft.behaviour, rules: draft.behaviour.rules?.filter(([a, b]) => a.trim() && b.trim()) };
    const { data, error } = await db.rpc("tm_save_bot", { p_id: draft.id || null, p_name: draft.name, p_description: draft.description, p_picture: draft.picture, p_behaviour: behaviour, p_place: draft.place, p_wanted: draft.wanted || null });
    if (error) { setBusy(false); setNote(error.message); return; }
    for (const key of changed) {
      const { error: mediaError } = await db.rpc("tm_save_bot_media", { p_id: data, p_slot: key, p_data: media[key] ?? "" });
      if (mediaError) { setBusy(false); put({ id: String(data) }); setNote(mediaError.message); await load(); return; }
    }
    setBusy(false);
    setDraft(null);
    setNote(draft.wanted ? "Zapisano. Jeśli bot ma być dla większej liczby osób, administracja musi go najpierw zatwierdzić." : "Zapisano. Znajdziesz go w czacie, w wyborze postaci.");
    await load();
  }
  async function remove(bot: Bot) {
    if (!window.confirm("Usunąć tego bota? Znikną też jego obrazki i muzyka.")) return;
    const { error } = await db.rpc("tm_delete_bot", { p_id: bot.id });
    setNote(error ? error.message : "Bot usunięty.");
    await load();
  }

  const picker = (key: string, label: string, value: string) => (
    <div key={key} className="grid content-start justify-items-center gap-1 rounded-lg bg-black/25 p-2 text-center text-xs">
      <label className="grid h-20 w-20 cursor-pointer place-items-center overflow-hidden rounded border-2 border-dashed border-white/25 hover:border-white/60">
        {value ? <BotFace bot="robot" picture={value} className="h-full w-full" /> : <span>Dodaj</span>}
        <input type="file" aria-label={label} accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm" className="sr-only" onChange={(e) => { void pick(key, e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <span>{label}</span>
      <span className="flex gap-2">
        <button type="button" className="underline" onClick={() => setDrawing(drawing === key ? "" : key)}>Rysuj</button>
        {value && <button type="button" className="underline" onClick={() => (key === "picture" ? put({ picture: "" }) : slot(key, ""))}>Usuń</button>}
      </span>
    </div>
  );

  if (!draft) return (
    <section className="grid gap-4">
      {note && <p role="status" className="tm-panel p-3">{note}</p>}
      <button type="button" className="tm-btn justify-self-start" onClick={() => void open(null)}>+ Nowy bot</button>
      {bots.map((bot) => (
        <article key={bot.id} className="tm-panel grid gap-3 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <BotFace bot="robot" picture={bot.picture ?? ""} className="h-16 w-16 shrink-0" />
            <div className="min-w-0 flex-1"><strong data-noedit>{bot.name}</strong><p className="text-sm text-white/60">{bot.wanted ? "Czeka na zatwierdzenie" : WANTED.find(([key]) => key === (bot.audience !== "person" ? bot.audience : bot.max > 2 ? "many" : ""))?.[1]}</p>
              {bot.note && <p className="text-sm text-amber-200"><span>Odpowiedź administracji:</span> <span data-noedit>{bot.note}</span></p>}</div>
            <button type="button" className="tm-ghost" onClick={() => setSending(sending === bot.id ? "" : bot.id)}>Wyślij</button>
            <button type="button" className="tm-ghost" onClick={() => void open(bot)}>Edytuj</button>
            <button type="button" className="tm-ghost" onClick={() => void remove(bot)}>Usuń</button>
          </div>
          {sending === bot.id && <SendGift db={db} kind="bot" item={bot.id} />}
        </article>
      ))}
      {!bots.length && <p className="tm-panel p-6 text-white/60">Nie masz jeszcze żadnego bota. Zacznij od nazwy, resztę podpowiemy.</p>}
    </section>
  );

  const b = draft.behaviour, traits = traitsOf(b.about ?? "");
  const sample = question.trim() ? ownAnswer(b, question) ?? flavour(b, "Netherite ogranicza odrzut, więc nie licz na wypychanie.", 0, true) : b.say?.hello || draft.description || ownLine(b, "hello", true) || "Cześć!";
  return (
    <form onSubmit={(e) => void save(e)} className="grid gap-5">
      {note && <p role="status" className="tm-panel p-3">{note}</p>}
      <section className="tm-panel grid gap-3 p-5">
        <h2 className="text-xl font-bold">Kim jest</h2>
        <div className="flex flex-wrap gap-2"><input className="tm-input min-w-52 flex-1" required minLength={2} maxLength={30} placeholder="Nazwa" value={draft.name} onChange={(e) => put({ name: e.target.value })} />
          <button type="button" className="tm-ghost" disabled={busy} onClick={() => void lookUp()}>Znajdź w internecie</button>
          <button type="button" className="tm-ghost" onClick={() => (draft.name.trim().length < 2 ? setNote("Najpierw wpisz nazwę.") : ghost())}>Stwórz duszka</button></div>
        {found && (found.length ? <div className="grid gap-2"><p className="text-sm text-white/60">Wybierz, o kogo chodzi. Opis pochodzi z Wikipedii (CC BY-SA), a duszek jest naszym własnym rysunkiem.</p>
          {found.map((page) => <button key={page.url} type="button" data-noedit className="rounded-lg bg-black/30 p-3 text-left text-sm hover:bg-black/50" onClick={() => take(page)}><strong>{page.title}</strong><span className="block text-white/70">{page.text.slice(0, 180)}</span></button>)}</div>
          : <p className="text-sm">Nic nie znaleziono. Opisz postać samodzielnie.</p>)}
        <textarea className="tm-input" rows={2} maxLength={300} placeholder="Krótki opis. Bot przywita się tym tekstem." value={draft.description} onChange={(e) => put({ description: e.target.value })} />
      </section>

      <section className="tm-panel grid gap-3 p-5">
        <h2 className="text-xl font-bold">Zachowanie</h2>
        <textarea className="tm-input" rows={4} maxLength={1000} placeholder="Opisz, jaki jest. Na przykład: nieśmiały duszek, odpowiada krótko, zawsze mówi: ojejku" value={b.about ?? ""} onChange={(e) => act({ about: e.target.value })} />
        {b.source && <p className="text-xs text-white/60"><span>Źródło opisu:</span> <a data-noedit className="break-all underline" href={b.source} target="_blank" rel="noreferrer">{b.source}</a></p>}
        <p className="text-sm text-white/60">Bot rozumie te cechy (kliknij, żeby dodać):</p>
        <div className="flex flex-wrap gap-1">{TRAITS.map((trait) => <button key={trait.name} type="button" className="tm-chip" aria-pressed={traits.includes(trait)} onClick={() => { if (!trait.match.test(b.about ?? "")) act({ about: `${b.about ? `${b.about.trim()}, ` : ""}${trait.name.toLowerCase()}`.slice(0, 1000) }); }}>{trait.name}</button>)}</div>
        <p className="text-xs text-white/60">Zna też polecenia: „odpowiada krótko”, „krzyczy”, „pisze małymi literami”, „zawsze mówi: …” i „zaczyna zdanie od: …”.</p>
        <details><summary className="cursor-pointer font-bold">Własne teksty</summary><div className="mt-3 grid gap-2">{SAYS.map(([key, label]) => <label key={key} className="grid gap-1 text-sm"><span>{label}</span><input className="tm-input" maxLength={400} value={b.say?.[key] ?? ""} onChange={(e) => act({ say: { ...b.say, [key]: e.target.value } })} /></label>)}</div></details>
        <details><summary className="cursor-pointer font-bold">Gdy ktoś napisze…</summary>
          <div className="mt-3 grid gap-2">
            {(b.rules ?? []).map((rule, i) => <div key={i} className="grid gap-2 sm:grid-cols-[1fr_2fr_auto]">
              <input className="tm-input" maxLength={80} placeholder="Słowa, po przecinku" value={rule[0]} onChange={(e) => act({ rules: b.rules!.map((r, n) => (n === i ? [e.target.value, r[1]] : r)) })} />
              <input className="tm-input" maxLength={400} placeholder="Bot odpowie tak" value={rule[1]} onChange={(e) => act({ rules: b.rules!.map((r, n) => (n === i ? [r[0], e.target.value] : r)) })} />
              <button type="button" className="tm-ghost" onClick={() => act({ rules: b.rules!.filter((_, n) => n !== i) })}>Usuń</button></div>)}
            {(b.rules?.length ?? 0) < 20 && <button type="button" className="tm-ghost justify-self-start" onClick={() => act({ rules: [...(b.rules ?? []), ["", ""]] })}>+ Dodaj odpowiedź</button>}
          </div></details>
        <div className="flex items-start gap-3 rounded-lg bg-black/25 p-3"><BotFace bot="robot" picture={draft.picture} className="h-12 w-12 shrink-0" /><div className="grid flex-1 gap-2"><p data-noedit className="tm-bubble">{sample}</p><input className="tm-input" maxLength={200} placeholder="Sprawdź, co odpowie" value={question} onChange={(e) => setQuestion(e.target.value)} /></div></div>
      </section>

      <section className="tm-panel grid gap-3 p-5">
        <h2 className="text-xl font-bold">Wygląd</h2>
        <p className="text-sm text-white/60">Obrazek, GIF albo MP4 do 2 MB. Puste miejsca pokazują główny wygląd.</p>
        <div className="flex flex-wrap gap-2">{picker("picture", "Nic nie robi", draft.picture)}{SLOTS.map(([key, label]) => picker(key, label, media[key] ?? ""))}</div>
        {drawing && <div className="rounded-lg bg-black/25 p-4"><h3 className="mb-3 font-bold"><span>Rysujesz:</span> <span>{drawing === "picture" ? "Nic nie robi" : SLOTS.find(([key]) => key === drawing)?.[1]}</span></h3>
          <PixelPad key={drawing} w={32} h={32} value={(drawing === "picture" ? draft.picture : media[drawing] ?? "").startsWith("data:image/") ? (drawing === "picture" ? draft.picture : media[drawing]) : ""} onChange={(data) => (drawing === "picture" ? put({ picture: data }) : slot(drawing, data))} /></div>}
        <div className="flex flex-wrap items-center gap-3 text-sm"><label className="tm-ghost cursor-pointer"><span>Dodaj muzykę (do 2 MB)</span><input type="file" accept="audio/*" className="sr-only" onChange={(e) => { void pick("music", e.target.files?.[0]); e.target.value = ""; }} /></label>
          {media.music && <><audio controls src={media.music} className="h-10" /><button type="button" className="underline" onClick={() => slot("music", "")}>Usuń</button></>}</div>
      </section>

      <section className="tm-panel grid gap-3 p-5">
        <h2 className="text-xl font-bold">Miejsce w czacie</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!draft.place.stand} onChange={(e) => put({ place: { ...draft.place, stand: e.target.checked } })} /> <span>Postać stoi w oknie czatu</span></label>
        {draft.place.stand && <>
          <p className="text-sm text-white/60">Kliknij albo przeciągnij, żeby ją postawić.</p>
          <div className="relative h-72 w-52 cursor-crosshair touch-none overflow-hidden rounded-lg border-2 border-white/25 bg-black/40" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); }}
            onPointerMove={(e) => { if (e.buttons !== 1) return; const box = e.currentTarget.getBoundingClientRect(); put({ place: { ...draft.place, x: Math.round(Math.min(100, Math.max(0, ((e.clientX - box.left) / box.width) * 100))), y: Math.round(Math.min(100, Math.max(0, ((e.clientY - box.top) / box.height) * 100))) } }); }}
            onClick={(e) => { const box = e.currentTarget.getBoundingClientRect(); put({ place: { ...draft.place, x: Math.round(((e.clientX - box.left) / box.width) * 100), y: Math.round(((e.clientY - box.top) / box.height) * 100) } }); }}>
            <div className="pointer-events-none absolute" style={{ left: `${draft.place.x}%`, top: `${draft.place.y}%`, width: `${(draft.place.size ?? 90) / 3.7}%`, translate: "-50% -50%" }}><BotFace bot="robot" picture={draft.picture} className="w-full" /></div>
          </div>
          <label className="grid max-w-xs gap-1 text-sm"><span>Wielkość</span><input type="range" min={40} max={240} value={draft.place.size} onChange={(e) => put({ place: { ...draft.place, size: Number(e.target.value) } })} /></label>
        </>}
      </section>

      <section className="tm-panel grid gap-3 p-5">
        <label className="grid gap-1"><span className="font-bold">Kto może z nim rozmawiać</span><select className="tm-input" value={draft.wanted} onChange={(e) => put({ wanted: e.target.value })}>{WANTED.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></label>
        {draft.wanted && <p className="text-sm text-white/60">To zatwierdza administracja. Do tego czasu bot działa tylko u Ciebie i u osób, którym go wyślesz.</p>}
        <div className="flex gap-2"><button className="tm-btn" disabled={busy}>Zapisz bota</button><button type="button" className="tm-ghost" onClick={() => setDraft(null)}>Anuluj</button></div>
      </section>
    </form>
  );
}
