"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/client";

type Creator = { id: string; user_id: string; account_nick: string | null; minecraft_username: string | null; bio: string; socials: Record<string, string>; avatar_url: string | null };
type Found = { user_id: string; nickname: string | null; email: string; created_at: string; roles: string[] };

const RANKS = [["trapcreator", "Trap Creator"], ["trapmasters", "TrapMaster"], ["admin", "Admin"], ["headadmin", "HeadAdmin"]] as const;
const head = (name: string | null) => (name && /^[A-Za-z0-9_]{3,16}$/.test(name) ? `https://mc-heads.net/body/${name}/220` : null);

export default function CreatorsPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [creators, setCreators] = useState<Creator[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [userId, setUserId] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [mc, setMc] = useState("");
  const [bio, setBio] = useState("");
  const [discord, setDiscord] = useState("");
  const [youtube, setYoutube] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [rank, setRank] = useState("trapcreator");
  const [found, setFound] = useState<Found[]>([]);
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data: list } = await db.rpc("tm_creator_directory");
    const all = (list ?? []) as Creator[];
    setCreators(all);
    const { data: auth } = await db.auth.getUser();
    if (!auth.user) return;
    setUserId(auth.user.id);
    const [{ data: roleRows }, { data: traps }] = await Promise.all([
      db.from("user_roles").select("role").eq("user_id", auth.user.id),
      db.from("traps").select("author_user_id").eq("published", true),
    ]);
    setRoles((roleRows ?? []).map((row: { role: string }) => row.role));
    const total: Record<string, number> = {};
    (traps ?? []).forEach((t: { author_user_id: string | null }) => { if (t.author_user_id) total[t.author_user_id] = (total[t.author_user_id] ?? 0) + 1; });
    setCounts(total);
    const mine = all.find((c) => c.user_id === auth.user.id);
    if (mine) { setMc(mine.minecraft_username ?? ""); setBio(mine.bio ?? ""); setDiscord(mine.socials?.discord ?? ""); setYoutube(mine.socials?.youtube ?? ""); }
  }, [db]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const owner = roles.includes("owner");
  const canEdit = owner || roles.includes("trapcreator");
  const manager = owner || roles.includes("headadmin");
  const ranks = owner ? RANKS : RANKS.filter(([key]) => key !== "headadmin");

  async function saveMine(event: FormEvent) {
    event.preventDefault();
    const { error } = await db.rpc("tm_save_my_creator_profile", { p_minecraft_username: mc.trim(), p_bio: bio.trim(), p_socials: { discord: discord.trim(), youtube: youtube.trim() } });
    setMessage(error ? error.message : "Twoja karta została zapisana.");
    if (!error) await load();
  }

  async function search(event: FormEvent) {
    event.preventDefault();
    const { data, error } = await db.rpc("tm_find_accounts", { p_identifier: identifier.trim() });
    setFound((data ?? []) as Found[]);
    setMessage(error ? error.message : data?.length ? "" : "Nie znaleziono konta.");
  }

  async function change(target: Found, grant: boolean) {
    const label = RANKS.find(([key]) => key === rank)?.[1];
    if (!window.confirm(`${grant ? "Nadać" : "Odebrać"} rangę ${label} kontu ${target.nickname ?? "bez nicku"} (${target.email})?`)) return;
    // The e-mail is unique, so the previewed account is exactly the one changed.
    const { error } = await db.rpc(grant ? "tm_grant_role_by_identifier" : "tm_revoke_role_by_identifier", { p_identifier: target.email, p_role: rank });
    setMessage(error ? error.message : grant ? "Ranga nadana." : "Ranga odebrana.");
    if (!error) {
      const { data } = await db.rpc("tm_find_accounts", { p_identifier: identifier.trim() });
      setFound((data ?? []) as Found[]);
      await load();
    }
  }

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <TopBar active="/update-1/creators" />
        <header className="tm-panel relative mb-10 overflow-hidden px-6 py-14 text-center">
          <p className="text-sm font-bold tracking-[.4em] text-red-300">TRAPMASTERS</p>
          <h1 className="mt-3 text-5xl font-black md:text-7xl">TRAP CREATORS</h1>
          <p className="mx-auto mt-4 max-w-2xl text-white/70">Ludzie, którzy budują trapy, które potem łapią wszystkich innych.</p>
        </header>

        {message && <p role="status" className="tm-panel mb-6 p-3">{message}</p>}

        <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {creators.map((c) => {
            const skin = head(c.minecraft_username);
            return (
              <article key={c.id} className="tm-panel tm-lift overflow-hidden text-center">
                <div className="flex h-60 items-end justify-center bg-gradient-to-b from-red-900/70 to-transparent pt-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {skin ? <img src={skin} alt="" className="h-52 drop-shadow-[0_10px_20px_rgba(239,68,68,.55)]" /> : <span className="pb-16 text-7xl">🕸️</span>}
                </div>
                <div className="p-5">
                  <h2 className="text-2xl font-black">{c.account_nick ?? c.minecraft_username ?? "TrapCreator"}</h2>
                  {c.minecraft_username && <p className="text-sm text-white/50">MC: {c.minecraft_username}</p>}
                  <p className="mt-3 whitespace-pre-wrap text-sm text-white/80">{c.bio}</p>
                  <p className="mt-3 text-sm font-bold text-red-300">Trapów: {counts[c.user_id] ?? 0}</p>
                  <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
                    {c.socials?.discord && <span className="tm-chip">Discord: {c.socials.discord}</span>}
                    {/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(c.socials?.youtube ?? "") && <a className="tm-chip" href={c.socials.youtube} target="_blank" rel="noreferrer">YouTube</a>}
                  </div>
                </div>
              </article>
            );
          })}
          {!creators.length && <p className="tm-panel p-8 text-center text-white/60 sm:col-span-2 lg:col-span-3">Jeszcze nikogo tu nie ma.</p>}
        </section>

        {canEdit && userId && (
          <form onSubmit={saveMine} className="tm-panel mt-10 grid gap-3 p-6 md:grid-cols-2">
            <h2 className="text-2xl font-black md:col-span-2">{creators.some((c) => c.user_id === userId) ? "Twoja karta" : "Dodaj siebie"}</h2>
            <input className="tm-input" maxLength={16} placeholder="Nick Minecraft" value={mc} onChange={(e) => setMc(e.target.value)} />
            <input className="tm-input" maxLength={60} placeholder="Discord" value={discord} onChange={(e) => setDiscord(e.target.value)} />
            <input className="tm-input md:col-span-2" type="url" placeholder="Link do kanału YouTube" value={youtube} onChange={(e) => setYoutube(e.target.value)} />
            <textarea className="tm-input md:col-span-2" rows={4} maxLength={500} placeholder="Kilka słów o sobie" value={bio} onChange={(e) => setBio(e.target.value)} />
            <button className="tm-btn justify-self-start">Zapisz</button>
          </form>
        )}

        {manager && (
          <section className="tm-panel mt-8 p-6">
            <h2 className="text-2xl font-black">Rangi po e-mailu lub nicku</h2>
            <p className="mt-2 text-sm text-white/60">Nick każdy ustawia sobie sam, więc przed nadaniem sprawdź e-mail znalezionego konta. Ranga Trap Creator od razu dodaje kartę na tej stronie.</p>
            <form onSubmit={search} className="mt-4 grid gap-3 md:grid-cols-[1fr_220px_auto]">
              <input className="tm-input" required placeholder="E-mail lub nick konta" value={identifier} onChange={(e) => setIdentifier(e.target.value)} />
              <select className="tm-input" value={rank} onChange={(e) => setRank(e.target.value)}>{ranks.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
              <button className="tm-btn">Szukaj konta</button>
            </form>
            {found.map((account) => (
              <article key={account.user_id} className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-black/40 p-4">
                <p><strong>{account.nickname ?? "(bez nicku)"}</strong><span className="block text-sm text-white/60">{account.email} · od {new Date(account.created_at).toLocaleDateString("pl-PL")} · rangi: {account.roles.join(", ") || "brak"}</span></p>
                <div className="flex gap-2">
                  <button type="button" className="tm-btn" onClick={() => void change(account, true)}>Nadaj</button>
                  <button type="button" className="tm-ghost" onClick={() => void change(account, false)}>Odbierz</button>
                </div>
              </article>
            ))}
          </section>
        )}

        <p className="mt-8 text-center text-sm text-white/50">Chcesz zostać Trap Creatorem? Otwórz ticket na <a href="https://discord.gg/sJaBPzx36" target="_blank" rel="noreferrer">naszym Discordzie</a>.</p>
      </div>
    </main>
  );
}
