"use client";

import { useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import BotFace from "./BotFace";

type Chat = { id: number; nick: string; bot: string; q: string; a: string; at: string };
type Gift = { id: string; kind: string; name: string | null; picture: string | null; message: string; status: string; at: string; incognito: boolean; alias: string; to: string; from: string | null };
const KINDS: Record<string, string> = { bot: "Bot", style: "Styl", avatar: "Profilowe", banner: "Baner" };
const STATES: Record<string, string> = { sent: "Czeka na odpowiedź", accepted: "Przyjęty", declined: "Odrzucony" };
const when = (at: string) => new Date(at).toLocaleString();

// Only for the Owner. People are told about it under the chat and in the gift form.
export default function AdminWatch({ db }: { db: ReturnType<typeof createClient> }) {
  const [view, setView] = useState<"chats" | "gifts">("chats");
  const [nick, setNick] = useState("");
  const [chats, setChats] = useState<Chat[]>([]);
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [more, setMore] = useState(false);
  const [note, setNote] = useState("");

  const load = useCallback(async (search: string, before?: number) => {
    const { data, error } = view === "chats" ? await db.rpc("tm_owner_chats", { p_nick: search || null, p_before: before ?? null }) : await db.rpc("tm_owner_gifts", { p_nick: search || null });
    setNote(error?.message ?? "");
    if (view === "gifts") { setGifts((data ?? []) as Gift[]); return; }
    const list = (data ?? []) as Chat[];
    setMore(list.length === 50);
    setChats((now) => (before ? [...now, ...list] : list));
  }, [db, view]);
  // Waits a moment, so not every letter asks the database.
  useEffect(() => { const timer = window.setTimeout(() => void load(nick.trim()), 300); return () => window.clearTimeout(timer); }, [load, nick]);

  return (
    <section className="grid gap-4">
      <div className="flex flex-wrap gap-2">
        <button type="button" className="tm-chip" aria-pressed={view === "chats"} onClick={() => setView("chats")}>Rozmowy z botami</button>
        <button type="button" className="tm-chip" aria-pressed={view === "gifts"} onClick={() => setView("gifts")}>Kto komu co wysłał</button>
        <button type="button" className="tm-ghost ml-auto" onClick={() => void load(nick.trim())}>Odśwież</button>
      </div>
      <input className="tm-input" maxLength={40} placeholder="Szukaj po nicku" value={nick} onChange={(e) => setNick(e.target.value)} />
      <p className="text-sm text-white/60">{view === "chats" ? "Rozmowy z ostatnich 30 dni. Zapisują się tylko u zalogowanych osób, które przeczytały informację o tym i kliknęły OK." : "Przy wysyłaniu jest informacja, że Owner widzi nadawcę. Starsze prezenty incognito nie pokazują nadawcy, bo wtedy tej informacji nie było."}</p>
      {note && <p role="status">{note}</p>}
      {view === "chats" && <>
        {chats.map((chat) => (
          <article key={chat.id} className="grid gap-2 rounded-lg bg-white/5 p-4 text-sm">
            <p className="flex flex-wrap gap-x-3 text-white/60"><strong data-noedit className="text-white">{chat.nick}</strong><span><span>Bot:</span> <span data-noedit>{chat.bot}</span></span><span className="ml-auto" data-noedit>{when(chat.at)}</span></p>
            <p data-noedit className="whitespace-pre-wrap break-words">{chat.q}</p>
            <p data-noedit className="whitespace-pre-wrap break-words border-l-2 border-white/25 pl-3 text-white/75">{chat.a}</p>
          </article>
        ))}
        {!chats.length && <p className="text-white/60">Nie ma tu jeszcze rozmów.</p>}
        {more && <button type="button" className="tm-ghost justify-self-start" onClick={() => void load(nick.trim(), chats[chats.length - 1].id)}>Pokaż starsze</button>}
      </>}
      {view === "gifts" && <>
        {gifts.map((gift) => (
          <article key={gift.id} className="flex flex-wrap items-center gap-4 rounded-lg bg-white/5 p-4 text-sm">
            {gift.picture && <BotFace bot="robot" picture={gift.picture} className="h-14 w-14 shrink-0" />}
            <div className="min-w-0 flex-1">
              <p><strong>{KINDS[gift.kind]}</strong> {gift.name && <span data-noedit>{gift.name}</span>}</p>
              <p><span>Od:</span> {gift.from ? <strong data-noedit>{gift.from}</strong> : <span className="text-white/60">Nieznany (starszy prezent)</span>} <span className="ml-3">Dla:</span> <strong data-noedit>{gift.to}</strong></p>
              {gift.incognito && <p className="text-amber-200"><span>Incognito jako</span> <span data-noedit>{gift.alias}</span></p>}
              {gift.message && <p data-noedit className="mt-1 whitespace-pre-wrap break-words text-white/75">{gift.message}</p>}
            </div>
            <div className="text-right text-white/60"><p>{STATES[gift.status]}</p><p data-noedit>{when(gift.at)}</p></div>
          </article>
        ))}
        {!gifts.length && <p className="text-white/60">Nic jeszcze nie wysłano.</p>}
      </>}
    </section>
  );
}
