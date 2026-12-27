"use client";

import { FormEvent, useState } from "react";
import type { createClient } from "../lib/supabase/client";

type Props = { db: ReturnType<typeof createClient>; kind: "bot" | "style" | "avatar" | "banner"; item?: string; picture?: string; onSent?: () => void };

// Sends a bot, a style or a picture to one person, openly or under a pseudonym.
export default function SendGift({ db, kind, item, picture, onSent }: Props) {
  const [nick, setNick] = useState("");
  const [text, setText] = useState("");
  const [hidden, setHidden] = useState(false);
  const [alias, setAlias] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");

  async function send(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const { error } = await db.rpc("tm_send_gift", { p_kind: kind, p_nick: nick, p_item: item ?? null, p_picture: picture ?? null, p_message: text, p_incognito: hidden, p_alias: hidden ? alias : "", p_told: true });
    setBusy(false);
    setNote(error ? error.message : "Prezent wysłany. Ta osoba sama wybierze, czy go przyjąć.");
    if (!error) { setNick(""); setText(""); onSent?.(); }
  }

  return (
    <form onSubmit={(e) => void send(e)} className="grid gap-3 rounded-lg bg-black/25 p-4">
      <h3 className="font-bold">Wyślij jako prezent</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <input className="tm-input" required maxLength={32} placeholder="Nick osoby na stronie" value={nick} onChange={(e) => setNick(e.target.value)} />
        <input className="tm-input" maxLength={300} placeholder="Wiadomość (nieobowiązkowa)" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /> <span>Wyślij incognito</span></label>
      {hidden && <>
        <input className="tm-input" required minLength={2} maxLength={30} placeholder="Pseudonim, którym się podpiszesz" value={alias} onChange={(e) => setAlias(e.target.value)} />
        <p className="text-xs text-white/60">Ta osoba zobaczy pseudonim i dopisek, że prezent wysłano incognito. </p>
      </>}
      <p className="text-xs text-white/60">Owner strony widzi, kto komu co wysłał, także przy wysyłce incognito.</p>
      <button className="tm-btn justify-self-start" disabled={busy || (!item && !picture)}>Wyślij prezent</button>
      {note && <p role="status" className="text-sm">{note}</p>}
    </form>
  );
}
