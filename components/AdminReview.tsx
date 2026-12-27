"use client";

import { useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";
import { cleanStyle, SLOTS } from "../lib/artistStyle";
import { scanSchematic } from "../lib/schemScan";
import type { Behaviour } from "../lib/botBehaviour";
import BotFace from "./BotFace";
import { WANTED } from "./StudioBots";

type Item = { kind: "bot" | "style" | "trap" | "gift"; id: string; rev: number; name: string; by: string; wanted?: string; text?: string; picture?: string | null; behaviour?: Behaviour; spec?: unknown; image?: string | null; video?: string | null; file?: string | null; flags?: string[]; reports?: string[]; to?: string; alias?: string; why?: string };
const KINDS = { bot: "Bot", style: "Styl", trap: "Trap z otwartej biblioteki", gift: "Zgłoszony prezent" };
const FLAGS: Record<string, string> = { first: "Pierwszy trap tego konta", words: "Możliwe brzydkie słowa", link: "Link w tekście", scan: "Bot nie widzi części trapa", reports: "Zgłoszenia graczy" };

export default function AdminReview({ db }: { db: ReturnType<typeof createClient> }) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [media, setMedia] = useState<Record<string, Record<string, string>>>({});
  const [scans, setScans] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const { data, error } = await db.rpc("tm_review_queue");
    if (error) setNote(error.message);
    setItems((data ?? []) as Item[]);
  }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  async function decide(item: Item, ok: boolean) {
    const why = ok || item.kind === "gift" ? "" : window.prompt("Dlaczego odrzucasz? Autor to zobaczy.");
    if (why === null) return;
    const { error } = await db.rpc("tm_review_decide", { p_kind: item.kind, p_id: item.id, p_rev: item.rev, p_ok: ok, p_note: why });
    setNote(error ? error.message : "Zapisano.");
    await load();
  }
  async function showMedia(item: Item) { const { data } = await db.rpc("tm_bot_media", { p_id: item.id }); setMedia((all) => ({ ...all, [item.id]: (data ?? {}) as Record<string, string> })); }
  async function scanAgain(item: Item) {
    const { data, error } = await db.storage.from("open-files").download(item.file!);
    const scan = data ? await scanSchematic(data, item.file!) : null;
    setScans((all) => ({ ...all, [item.id]: error || !scan ? "Nie udało się pobrać pliku." : !scan.ok ? "To nie jest prawdziwy plik schematu." : scan.looks === "trap" ? "Prawdziwy schemat z częściami trapa." : "Prawdziwy schemat, ale bez typowych części trapa." }));
    if (data && scan?.ok) { const link = document.createElement("a"); link.href = URL.createObjectURL(data); link.download = `${item.name.replace(/[^\p{L}\p{N} _-]/gu, "") || "trap"}.${item.file!.split(".").pop()}`; link.click(); URL.revokeObjectURL(link.href); }
  }

  return (
    <section className="space-y-4">
      <h2 className="text-xl font-bold">Do zatwierdzenia</h2>
      {note && <p role="status" className="rounded-lg bg-white/10 p-3">{note}</p>}
      {items?.map((item) => {
        const spec = item.kind === "style" ? cleanStyle(item.spec) : null;
        return (
          <article key={item.kind + item.id} className="grid gap-3 rounded-lg bg-white/5 p-4">
            <div className="flex flex-wrap items-center gap-4">
              {item.picture && <BotFace bot="robot" picture={item.picture} className="h-20 w-20 shrink-0" />}
              <div className="min-w-0 flex-1"><p className="text-sm text-white/60">{KINDS[item.kind]}</p><strong data-noedit className="text-lg">{item.name}</strong>
                <p className="text-sm"><span>Autor:</span> <span data-noedit>{item.by}</span></p>
                {item.to && <p className="text-sm"><span>Dla:</span> <span data-noedit>{item.to}</span></p>}
                {item.alias && <p className="text-sm"><span>Podpis incognito:</span> <span data-noedit>{item.alias}</span></p>}
                {item.wanted && <p className="text-sm"><span>Dla kogo:</span> <span>{WANTED.find(([key]) => key === item.wanted)?.[1]}</span></p>}</div>
            </div>
            {item.text && <p data-noedit className="whitespace-pre-wrap text-sm">{item.text}</p>}
            {item.why && <p className="text-sm text-amber-200"><span>Powód zgłoszenia:</span> <span data-noedit>{item.why}</span></p>}
            {!!item.flags?.length && <p className="flex flex-wrap gap-1">{item.flags.map((flag) => <span key={flag} className="tm-chip">{FLAGS[flag] ?? flag}</span>)}</p>}
            {item.reports?.filter(Boolean).map((why, i) => <p key={i} data-noedit className="text-sm text-amber-200">{why}</p>)}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {item.image && <img src={item.image} alt="" className="max-h-96 rounded-lg object-contain" />}
            {item.video && <video src={item.video} controls preload="metadata" className="max-h-96 rounded-lg" />}
            {item.behaviour && <details className="text-sm"><summary className="cursor-pointer">Zachowanie i teksty</summary><div data-noedit className="mt-2 grid gap-1 whitespace-pre-wrap">{item.behaviour.about}{[item.behaviour.persona, item.behaviour.calls, item.behaviour.emoji, item.behaviour.likes, item.behaviour.hates, ...(item.behaviour.idle ?? [])].filter(Boolean).map((line, i) => <p key={`p${i}`}>• {line}</p>)}{Object.values(item.behaviour.say ?? {}).filter(Boolean).map((line, i) => <p key={i}>• {line}</p>)}{item.behaviour.rules?.map(([a, b], i) => <p key={`r${i}`}>{a} → {b}</p>)}</div></details>}
            {spec && <div className="flex flex-wrap items-center gap-2"><span className="h-10 w-10 rounded" style={{ background: `hsl(${spec.h} ${spec.s}% 50%)` }} />
              {[...SLOTS.flatMap(([key]) => spec[key] ?? []), ...spec.extras.map((extra) => extra.img)].map((image, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={image} alt="" className="h-16 max-w-48 rounded bg-black/40 object-contain [image-rendering:pixelated]" />
              ))}</div>}
            {item.kind === "bot" && (media[item.id] ? <div className="flex flex-wrap items-center gap-2">{Object.entries(media[item.id]).map(([slot, data]) => /^(music$|m_)/.test(slot) ? <audio key={slot} controls src={data} /> : <BotFace key={slot} bot="robot" picture={data} className="h-16 w-16" />)}{!Object.keys(media[item.id]).length && <span className="text-sm">Bez dodatkowych obrazków i muzyki.</span>}</div> : <button type="button" className="tm-ghost justify-self-start text-sm" onClick={() => void showMedia(item)}>Pokaż wszystkie obrazki i muzykę</button>)}
            {item.file && <div className="flex flex-wrap items-center gap-3 text-sm"><button type="button" className="tm-ghost" onClick={() => void scanAgain(item)}>Sprawdź i pobierz schemat</button>{scans[item.id] && <span>{scans[item.id]}</span>}</div>}
            <div className="flex flex-wrap gap-2"><button type="button" className="tm-btn" onClick={() => void decide(item, true)}>{item.kind === "gift" ? "Prezent jest w porządku" : "Zatwierdź"}</button><button type="button" className="tm-ghost" onClick={() => void decide(item, false)}>{item.kind === "gift" ? "Usuń prezent" : "Odrzuć"}</button></div>
          </article>
        );
      })}
      {items && !items.length && <p className="rounded-lg bg-white/5 p-5 text-white/60">Nic nie czeka na sprawdzenie.</p>}
    </section>
  );
}
