"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { readFile } from "../lib/gameTextures";
import AdminTextures from "./AdminTextures";
import BotFace from "./BotFace";

// The Owner makes assistants for the chat: a picture, a name and a description.
// The Owner and HeadAdmins give the personal ones to chosen accounts.
type Assistant = { id: string; name: string; description: string; picture: string | null; builtin: string | null; audience: string; people: { id: string; nick: string }[] };
const AUDIENCES: [string, string][] = [["owner", "Tylko dla mnie"], ["person", "Dla wybranych osób"], ["creators", "Dla Trap Creators"], ["everyone", "Dla każdego"]];
const EMPTY = { id: "", name: "", description: "", picture: null as string | null, audience: "person" };

// Pictures are cut to a square and made small enough to live next to the assistant.
async function shrink(file: File) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  for (const size of [320, 224, 160, 112]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d")!;
    // Pixel art stays sharp, photographs stay smooth.
    context.imageSmoothingEnabled = side > size;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 6, side, side, 0, 0, size, size);
    const data = canvas.toDataURL("image/webp", 0.9);
    if (data.length <= 250000) return data;
  }
  throw new Error("too large");
}

export default function AdminAssistants({ db, owner }: { db: ReturnType<typeof createClient>; owner: boolean }) {
  const [list, setList] = useState<Assistant[]>([]);
  const [draft, setDraft] = useState(EMPTY);
  const [person, setPerson] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await db.rpc("tm_list_assistants");
    if (error) setMessage(error.message);
    setList((data ?? []) as Assistant[]);
  }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function pick(file: File | undefined) {
    if (!file) return;
    // A GIF or a film keeps moving, so it is taken as it is.
    const moving = /^(image\/gif|video\/(mp4|webm))$/.test(file.type);
    if (moving && file.size > 2000000) { setMessage("GIF albo film może mieć najwyżej 2 MB."); return; }
    try { const picture = moving ? await readFile(file) : await shrink(file); setDraft((now) => ({ ...now, picture })); setMessage(""); } catch { setMessage("Nie udało się wczytać obrazka."); }
  }
  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { error } = await db.rpc("tm_save_assistant", { p_id: draft.id || null, p_name: draft.name, p_description: draft.description, p_picture: draft.picture ?? "", p_audience: draft.audience });
    setBusy(false);
    setMessage(error ? error.message : draft.id ? "Asystent zapisany." : "Asystent dodany.");
    if (!error) { setDraft(EMPTY); await load(); }
  }
  async function give(event: FormEvent, assistant: Assistant) {
    event.preventDefault();
    const { data, error } = await db.rpc("tm_give_assistant", { p_id: assistant.id, p_identifier: person[assistant.id] ?? "" });
    setMessage(error ? error.message : `${assistant.name} jest teraz dostępny dla konta ${data}.`);
    if (!error) { setPerson({ ...person, [assistant.id]: "" }); await load(); }
  }
  async function take(assistant: Assistant, user: { id: string; nick: string }) {
    const { error } = await db.rpc("tm_take_assistant", { p_id: assistant.id, p_user: user.id });
    setMessage(error ? error.message : `Zabrano dostęp: ${user.nick}.`);
    if (!error) await load();
  }
  async function remove(assistant: Assistant) {
    if (!window.confirm(`Usunąć asystenta ${assistant.name}?`)) return;
    const { error } = await db.rpc("tm_delete_assistant", { p_id: assistant.id });
    setMessage(error ? error.message : "Asystent usunięty.");
    if (!error) { if (draft.id === assistant.id) setDraft(EMPTY); await load(); }
  }

  return (
    <section className="space-y-4">
      {message && <p role="status" className="rounded-lg bg-white/10 p-3">{message}</p>}
      {owner && (
        <form onSubmit={(e) => void save(e)} className="grid gap-3 rounded-lg bg-white/5 p-5 sm:grid-cols-[auto_1fr]">
          <label className="grid h-36 w-36 cursor-pointer place-items-center overflow-hidden rounded-lg border-2 border-dashed border-white/25 bg-black/25 text-center text-sm hover:border-white/60">
            {draft.picture ? <BotFace bot="robot" picture={draft.picture} className="h-full w-full" /> : <span className="p-3">Wybierz obrazek, GIF albo MP4</span>}
            <input type="file" aria-label="Obrazek asystenta" accept="image/png,image/jpeg,image/webp,image/gif,video/mp4,video/webm" className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
          <div className="grid content-start gap-3">
            <h2 className="text-lg font-bold">{draft.id ? "Zmień asystenta" : "Nowy asystent"}</h2>
            <input className="tm-input" required minLength={2} maxLength={30} placeholder="Nazwa" value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} />
            <textarea className="tm-input" rows={3} maxLength={300} placeholder="Krótki opis. Asystent przywita się tym tekstem." value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
            <label className="grid gap-1 text-sm">Kto może z nim rozmawiać<select className="tm-input" value={draft.audience} onChange={(e) => setDraft({ ...draft, audience: e.target.value })}>{AUDIENCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <div className="flex flex-wrap gap-2">
              <button className="tm-btn" disabled={busy}>{draft.id ? "Zapisz" : "Dodaj asystenta"}</button>
              {draft.picture && <button type="button" className="tm-ghost" onClick={() => setDraft({ ...draft, picture: null })}>Usuń obrazek</button>}
              {draft.id && <button type="button" className="tm-ghost" onClick={() => setDraft(EMPTY)}>Anuluj</button>}
            </div>
          </div>
        </form>
      )}
      {list.map((a) => (
        <article key={a.id} className="grid gap-3 rounded-lg bg-white/5 p-4">
          <div className="flex flex-wrap items-center gap-4">
            <BotFace bot={a.builtin ?? "robot"} picture={a.picture ?? ""} className="h-16 w-16 shrink-0" />
            <div data-noedit className="min-w-0 flex-1"><strong>{a.name}</strong><p className="text-sm text-white/70">{a.description}</p></div>
            <span className="text-sm text-white/60">{AUDIENCES.find(([key]) => key === a.audience)?.[1]}</span>
            {owner && <button type="button" className="tm-ghost" onClick={() => { setDraft({ id: a.id, name: a.name, description: a.description, picture: a.picture, audience: a.audience }); window.scrollTo({ top: 0, behavior: "smooth" }); }}>Edytuj</button>}
            {owner && !a.builtin && <button type="button" className="tm-ghost" onClick={() => void remove(a)}>Usuń</button>}
          </div>
          {a.audience === "person" && <>
            <form onSubmit={(e) => void give(e, a)} className="flex flex-col gap-2 sm:flex-row"><input className="tm-input" required placeholder="Nick lub e-mail osoby" value={person[a.id] ?? ""} onChange={(e) => setPerson({ ...person, [a.id]: e.target.value })} /><button className="tm-btn shrink-0">Daj dostęp</button></form>
            {!!a.people.length && <ul data-noedit className="flex flex-wrap gap-2">{a.people.map((p) => <li key={p.id} className="tm-chip">{p.nick} <button type="button" className="ml-1 underline" onClick={() => void take(a, p)}>zabierz</button></li>)}</ul>}
          </>}
        </article>
      ))}
      {owner && <AdminTextures db={db} />}
    </section>
  );
}
