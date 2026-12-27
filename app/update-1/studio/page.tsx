"use client";

import { useCallback, useEffect, useState } from "react";
import PixelPad from "@/components/PixelPad";
import SendGift from "@/components/SendGift";
import StudioBots from "@/components/StudioBots";
import StudioStyles from "@/components/StudioStyles";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/client";
import { toBlob, wearPicture } from "@/lib/pictures";

const TABS = [["bots", "Boty"], ["styles", "Style strony"], ["avatar", "Profilowe"], ["banner", "Banery"], ["sent", "Wysłane"]] as const;
const KINDS: Record<string, string> = { bot: "Bot", style: "Styl", avatar: "Profilowe", banner: "Baner" };
const STATES: Record<string, string> = { sent: "Czeka na odpowiedź", accepted: "Przyjęty", declined: "Odrzucony" };
type Sent = { id: string; kind: string; to: string; incognito: boolean; alias: string; name: string | null; status: string; at: string };

export default function StudioPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [me, setMe] = useState<{ id: string; artist: boolean } | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("bots");
  const [pictures, setPictures] = useState({ avatar: "", banner: "" });
  const [sent, setSent] = useState<Sent[]>([]);
  const [note, setNote] = useState("");

  useEffect(() => {
    void (async () => {
      const { data } = await db.auth.getUser();
      const { data: artist } = data.user ? await db.rpc("tm_has_role", { p_roles: ["artist"] }) : { data: false };
      setMe({ id: data.user?.id ?? "", artist: artist === true });
    })();
  }, [db]);
  const loadSent = useCallback(async () => { const { data } = await db.rpc("tm_sent_gifts"); setSent((data ?? []) as Sent[]); }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { if (me?.artist && tab === "sent") void loadSent(); }, [me, tab, loadSent]);

  async function wear(kind: "avatar" | "banner") {
    try { await wearPicture(db, me!.id, kind, toBlob(pictures[kind])); setNote("Założone na Twoje konto."); } catch (error) { setNote((error as Error).message); }
  }

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <TopBar active="/update-1/studio" />
        <h1 className="text-4xl font-black">Pracownia Artysty</h1>
        <p className="mb-6 mt-2 text-white/70">Twórz boty, style strony, profilowe i banery. Dla siebie, dla znajomych albo dla wszystkich.</p>
        {!me && <p>Sprawdzanie konta…</p>}
        {me && !me.artist && <div className="tm-panel grid justify-items-start gap-4 p-6"><p>To miejsce jest dla rangi Artysta. Chcesz ją dostać? Wejdź na Discorda i napisz na tickecie, co umiesz stworzyć.</p><a href="https://discord.gg/YPbJNKRJZp" target="_blank" rel="noreferrer" className="tm-btn">Otwórz ticket na Discordzie</a></div>}
        {me?.artist && <>
          <div className="mb-5 flex flex-wrap gap-2">{TABS.map(([key, label]) => <button key={key} type="button" className="tm-chip" aria-pressed={tab === key} onClick={() => { setTab(key); setNote(""); }}>{label}</button>)}</div>
          {tab === "bots" && <StudioBots db={db} />}
          {tab === "styles" && <StudioStyles db={db} />}
          {(tab === "avatar" || tab === "banner") && <section className="tm-panel grid gap-4 p-5">
            <h2 className="text-xl font-bold">{tab === "avatar" ? "Narysuj profilowe" : "Narysuj baner konta"}</h2>
            <PixelPad key={tab} w={tab === "avatar" ? 64 : 160} h={tab === "avatar" ? 64 : 40} value={pictures[tab]} onChange={(data) => setPictures((all) => ({ ...all, [tab]: data }))} />
            <button type="button" className="tm-ghost justify-self-start" disabled={!pictures[tab]} onClick={() => void wear(tab)}>Załóż na swoje konto</button>
            {note && <p role="status">{note}</p>}
            <SendGift key={`g${tab}`} db={db} kind={tab} picture={pictures[tab]} />
          </section>}
          {tab === "sent" && <section className="grid gap-2">
            {sent.map((gift) => <article key={gift.id} className="tm-panel flex flex-wrap items-center gap-x-4 gap-y-1 p-4 text-sm"><strong>{KINDS[gift.kind]}</strong>{gift.name && <span data-noedit>{gift.name}</span>}<span><span>Dla:</span> <span data-noedit>{gift.to}</span></span>{gift.incognito && <span className="text-white/60"><span>Incognito jako</span> <span data-noedit>{gift.alias}</span></span>}<span className="ml-auto">{STATES[gift.status]}</span></article>)}
            {!sent.length && <p className="tm-panel p-6 text-white/60">Nic jeszcze nie wysłano.</p>}
          </section>}
        </>}
      </div>
    </main>
  );
}
