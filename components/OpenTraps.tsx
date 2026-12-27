"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { SCHEM_TYPES, fileHash, scanSchematic, type Scan } from "../lib/schemScan";
import { ARMORS, FIT_KEYS, type Fit } from "../lib/traps";

type Db = ReturnType<typeof createClient>;
type Mine = { id: string; title: string; state: "pending" | "approved" | "rejected"; note: string; file: string | null };
const STATES = { pending: "Czeka na sprawdzenie", approved: "Opublikowany", rejected: "Odrzucony" };
const MEDIA: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp", "image/gif": "gif", "video/mp4": "mp4", "video/webm": "webm" };
const EMPTY = { title: "", description: "", armor: [] as string[], puller: "any" as Fit, totems: "any" as Fit, feather: "any" as Fit };

// Anybody with an account may add a trap here. The scan reads the schematic before
// it leaves the browser; the database checks the words and the limits once more.
export default function OpenTraps({ db, userId, onAdded }: { db: Db; userId: string; onAdded: () => void }) {
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState<File | null>(null);
  const [scan, setScan] = useState<Scan | null>(null);
  const [media, setMedia] = useState<File | null>(null);
  const [mine, setMine] = useState<Mine[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(async () => { const { data } = await db.rpc("tm_my_open_traps"); setMine((data ?? []) as Mine[]); }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function choose(next: File | undefined) {
    if (!next) return;
    setFile(next); setScan(null); setNote("");
    setScan(await scanSchematic(next, next.name));
  }
  function show(next: File | undefined) {
    if (!next) return;
    if (!MEDIA[next.type] || next.size > 15 * 1024 * 1024) { setNote("Dodaj zdjęcie albo nagranie do 15 MB (PNG, JPG, WEBP, GIF, MP4, WEBM)."); return; }
    setMedia(next); setNote("");
  }

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!file || !scan?.ok) { setNote(scan?.why ?? "Dodaj plik schematu."); return; }
    if (!media) { setNote("Dodaj zdjęcie albo nagranie trapa."); return; }
    setBusy(true);
    setNote("Bot sprawdza zgłoszenie…");
    const paths: [string, string][] = [];
    try {
      const { data: clean, error: wordError } = await db.rpc("tm_text_ok", { p_text: `${form.title} . ${form.description} . ${file.name}` });
      if (wordError) throw new Error(wordError.message);
      if (clean === false) throw new Error("Filtr znalazł niedozwolone słowa. Popraw tekst.");
      const id = crypto.randomUUID();
      const schematic = `${userId}/${id}.${file.name.split(".").pop()!.toLowerCase()}`, picture = `${userId}/${id}.${MEDIA[media.type]}`;
      for (const [bucket, path, body, type] of [["open-files", schematic, file, "application/octet-stream"], ["open-media", picture, media, media.type]] as [string, string, File, string][]) {
        const { error } = await db.storage.from(bucket).upload(path, body, { contentType: type });
        if (error) throw new Error(/policy|security/i.test(error.message) ? "Za dużo plików na dziś. Spróbuj jutro." : error.message);
        paths.push([bucket, path]);
      }
      const { data: state, error } = await db.rpc("tm_add_open_trap", { p: { title: form.title, description: form.description, schematic_path: schematic, media_path: picture, hash: await fileHash(file), looks: scan.looks, file_name: file.name, armor_types: form.armor, puller_fit: form.puller, totems_fit: form.totems, feather_fit: form.feather } });
      if (error) throw new Error(error.message);
      setNote(state === "approved" ? "Trap jest już w otwartej bibliotece." : "Trap wysłany. Administracja go sprawdzi, a Ty dostaniesz powiadomienie.");
      setForm(EMPTY); setFile(null); setScan(null); setMedia(null); setAdding(false);
      await load();
      onAdded();
    } catch (error) {
      // Files without a trap are of no use to anybody.
      await Promise.all(paths.map(([bucket, path]) => db.storage.from(bucket).remove([path])));
      setNote((error as Error).message);
    }
    setBusy(false);
  }
  async function remove(trap: Mine) {
    if (!window.confirm("Usunąć ten trap z biblioteki?")) return;
    const { error } = await db.rpc("tm_delete_open_trap", { p_id: trap.id });
    if (!error && trap.file) await db.storage.from("open-files").remove([trap.file]);
    setNote(error ? error.message : "Trap usunięty.");
    await load();
    onAdded();
  }

  return (
    <section className="tm-panel mb-6 grid gap-4 p-5">
      {note && <p role="status" className="rounded-lg bg-black/30 p-3">{note}</p>}
      {!adding && <button type="button" className="tm-btn justify-self-start" onClick={() => setAdding(true)}>+ Dodaj swój trap</button>}
      {adding && (
        <form onSubmit={(e) => void send(e)} className="grid gap-3">
          <h2 className="text-xl font-bold">Nowy trap w otwartej bibliotece</h2>
          <input className="tm-input" required minLength={3} maxLength={80} placeholder="Nazwa trapa" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea className="tm-input" required rows={4} minLength={20} maxLength={600} placeholder="Krótki opis: jak działa i na kogo jest" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="tm-ghost cursor-pointer"><span>{file ? "Zmień schemat" : "Wybierz plik schematu"}</span><input type="file" className="sr-only" accept={SCHEM_TYPES.map((t) => `.${t}`).join()} onChange={(e) => { void choose(e.target.files?.[0]); e.target.value = ""; }} /></label>
            <label className="tm-ghost cursor-pointer"><span>{media ? "Zmień zdjęcie lub nagranie" : "Wybierz zdjęcie lub nagranie"}</span><input type="file" className="sr-only" accept={Object.keys(MEDIA).join()} onChange={(e) => { show(e.target.files?.[0]); e.target.value = ""; }} /></label>
            {file && <p className="text-sm"><span data-noedit className="block break-all">{file.name}</span>{!scan ? <span>Sprawdzanie pliku…</span> : !scan.ok ? <span className="text-red-300">{scan.why}</span> : <><span className="text-emerald-300">Prawdziwy schemat</span> {scan.size !== "mcworld" && <span data-noedit>({scan.size})</span>}{scan.looks === "other" && <span className="block text-amber-200">Bot nie widzi w nim części trapa, więc sprawdzi go człowiek.</span>}</>}</p>}
            {media && <p data-noedit className="break-all text-sm">{media.name}</p>}
          </div>
          <p className="text-xs text-white/60">Pliki: .schem, .schematic, .litematic, .lit, .mcworld, .mcstructure, .nbt do 10 MB.</p>
          <p className="text-sm">Na jaką zbroję działa?</p>
          <div className="flex flex-wrap gap-1">{ARMORS.map((a) => <button key={a} type="button" className="tm-chip" aria-pressed={form.armor.includes(a)} onClick={() => setForm({ ...form, armor: form.armor.includes(a) ? form.armor.filter((x) => x !== a) : [...form.armor, a] })}>{a}</button>)}</div>
          <div className="grid gap-3 sm:grid-cols-3">{FIT_KEYS.map(([key, label]) => <select key={key} className="tm-input" aria-label={label} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value as Fit })}><option value="any">{label}: dowolnie</option><option value="yes">{label}: tak</option><option value="no">{label}: nie</option></select>)}</div>
          <p className="text-sm text-white/70">Dodawaj tylko trapy, które masz prawo udostępnić. Pierwszy trap każdego konta sprawdza człowiek.</p>
          <div className="flex gap-2"><button className="tm-btn" disabled={busy || !scan?.ok || !media}>Wyślij trap</button><button type="button" className="tm-ghost" onClick={() => setAdding(false)}>Anuluj</button></div>
        </form>
      )}
      {!!mine.length && <details><summary className="cursor-pointer font-bold">Moje trapy</summary><ul className="mt-3 grid gap-2 text-sm">{mine.map((trap) => <li key={trap.id} className="flex flex-wrap items-center gap-3 rounded-lg bg-black/25 p-3"><strong data-noedit>{trap.title}</strong><span className="text-white/60">{STATES[trap.state]}</span>{trap.note && <span data-noedit className="text-amber-200">{trap.note}</span>}<button type="button" className="ml-auto underline" onClick={() => void remove(trap)}>Usuń</button></li>)}</ul></details>}
    </section>
  );
}
