"use client";

import { useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { toBlob, wearPicture } from "../lib/pictures";
import BotFace from "./BotFace";

type Gift = { id: string; kind: "bot" | "style" | "avatar" | "banner"; from: string; incognito: boolean; message: string; name: string | null; picture: string | null; status: string; reported: boolean; at: string };
const KINDS = { bot: "Bot do czatu", style: "Styl strony", avatar: "Profilowe", banner: "Baner konta" };

// Presents from artists. Nothing changes on the account until its owner says yes.
export default function Gifts({ db, userId, onWorn }: { db: ReturnType<typeof createClient>; userId: string; onWorn: () => void }) {
  const [gifts, setGifts] = useState<Gift[]>([]);
  const [off, setOff] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const [{ data }, { data: prefs }] = await Promise.all([db.rpc("tm_my_gifts"), db.rpc("tm_my_prefs")]);
    setGifts((data ?? []) as Gift[]);
    setOff((prefs as { gifts_off?: boolean } | null)?.gifts_off === true);
  }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function answer(gift: Gift, yes: boolean) {
    setBusy(gift.id);
    try {
      if (yes && (gift.kind === "avatar" || gift.kind === "banner")) await wearPicture(db, userId, gift.kind, toBlob(gift.picture!));
      const { error } = await db.rpc("tm_answer_gift", { p_id: gift.id, p_accept: yes });
      if (error) throw new Error(error.message);
      setNote(!yes ? "Prezent odrzucony." : gift.kind === "bot" ? "Bot czeka w czacie, w wyborze postaci." : gift.kind === "style" ? "Styl włączysz w Ustawieniach, w zakładce Style." : "Założone na Twoje konto.");
      if (gift.kind === "style") window.dispatchEvent(new Event("trapmasters-styles-change"));
      if (yes) onWorn();
      await load();
    } catch (error) { setNote((error as Error).message); }
    setBusy("");
  }
  async function report(gift: Gift) {
    const why = window.prompt("Co jest nie tak z tym prezentem?");
    if (!why?.trim()) return;
    const { error } = await db.rpc("tm_report_gift", { p_id: gift.id, p_why: why });
    setNote(error ? error.message : "Zgłoszenie wysłane. Administracja sprawdzi prezent i nadawcę.");
    await load();
  }
  async function toggle() {
    const { error } = await db.rpc("tm_my_prefs", { p_gifts_off: !off });
    if (error) setNote(error.message); else setOff(!off);
  }

  return (
    <section id="prezenty" className="tm-panel mt-6 p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Prezenty od Artystów</h2>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={off} onChange={() => void toggle()} /> <span>Nie przyjmuję prezentów</span></label></div>
      {note && <p role="status" className="mb-3 rounded-lg bg-black/30 p-3 text-sm">{note}</p>}
      <div className="grid gap-3">
        {gifts.map((gift) => (
          <article key={gift.id} className="grid gap-3 rounded-lg bg-black/25 p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {gift.kind === "banner" && gift.picture && <img src={gift.picture} alt="" className="aspect-[4/1] w-full rounded object-cover [image-rendering:pixelated]" />}
            <div className="flex flex-wrap items-center gap-4">
              {gift.kind !== "banner" && gift.picture && <BotFace bot="robot" picture={gift.picture} className="h-16 w-16 shrink-0" />}
              <div className="min-w-0 flex-1 text-sm"><strong className="text-base">{KINDS[gift.kind]}</strong> {gift.name && <span data-noedit>{gift.name}</span>}
                <p><span>Od:</span> <span data-noedit>{gift.from}</span></p>
                {gift.message && <p data-noedit className="mt-1 whitespace-pre-wrap text-white/80">{gift.message}</p>}
                {gift.incognito && <p className="mt-1 text-xs text-amber-200">Wysłane incognito. To pseudonim, a nie nick z tej strony.</p>}</div>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {gift.reported ? <span className="text-white/60">Zgłoszone</span> : <>
                {(gift.status !== "accepted" && !(gift.status === "declined" && (gift.kind === "bot" || gift.kind === "style"))) && <button type="button" className="tm-btn" disabled={!!busy} onClick={() => void answer(gift, true)}>{gift.kind === "bot" || gift.kind === "style" ? "Przyjmij" : "Załóż"}</button>}
                {gift.status === "accepted" && <span>Przyjęty</span>}{gift.status === "declined" && <span className="text-white/60">Odrzucony</span>}
                {gift.status !== "declined" && <button type="button" className="tm-ghost" disabled={!!busy} onClick={() => void answer(gift, false)}>Odrzuć</button>}
                <button type="button" className="underline" onClick={() => void report(gift)}>Zgłoś</button></>}
            </div>
          </article>
        ))}
        {!gifts.length && <p className="text-white/50">Jeszcze pusto.</p>}
      </div>
    </section>
  );
}
