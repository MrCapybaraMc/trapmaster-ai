"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Reviews, { ScoreLine, useScores } from "@/components/Ratings";
import SkinHead from "@/components/SkinHead";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/client";
import { SOCIALS, skinFile, skinTexture, socialUrl } from "@/lib/socials";

type Creator = { id: string; user_id: string; account_nick: string | null; minecraft_username: string | null; bio: string; socials: Record<string, string>; avatar_url: string | null };
type Found = { user_id: string; nickname: string | null; email: string; created_at: string; roles: string[] };

const RANKS = [["trapcreator", "Trap Creator"], ["trapmasters", "TrapMaster"], ["admin", "Admin"], ["headadmin", "HeadAdmin"]] as const;

export default function CreatorsPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [creators, setCreators] = useState<Creator[]>([]);
  const [scores, refreshScores] = useScores(db);
  const [opened, setOpened] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [userId, setUserId] = useState("");
  const [roles, setRoles] = useState<string[]>([]);
  const [mc, setMc] = useState("");
  const [bio, setBio] = useState("");
  const [discord, setDiscord] = useState("");
  const [links, setLinks] = useState<Record<string, string>>({});
  const [identifier, setIdentifier] = useState("");
  const [rank, setRank] = useState("trapcreator");
  const [found, setFound] = useState<Found[]>([]);
  const [message, setMessage] = useState("");
  const [editing, setEditing] = useState(false);
  const [still, setStill] = useState(false);

  const load = useCallback(async () => {
    const { data: list } = await db.rpc("tm_creator_directory");
    const all = (list ?? []) as Creator[];
    setCreators(all);
    const { data: auth } = await db.auth.getUser();
    if (!auth.user) {
      const { data: open } = await db.rpc("tm_public_traps");
      const seen: Record<string, number> = {};
      // Guests do not receive account ids, so traps are matched by author name.
      for (const c of all) seen[c.user_id] = ((open ?? []) as { author_name: string }[]).filter((t) => t.author_name === (c.account_nick ?? c.minecraft_username)).length;
      setCounts(seen);
      return;
    }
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
    if (mine) { setMc(mine.minecraft_username ?? ""); setBio(mine.bio ?? ""); setDiscord(mine.socials?.discord ?? ""); setLinks(mine.socials ?? {}); }
  }, [db]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  const owner = roles.includes("owner");
  const canEdit = owner || roles.includes("trapcreator");
  const manager = owner || roles.includes("headadmin");
  const ranks = owner ? RANKS : RANKS.filter(([key]) => key !== "headadmin");

  const listed = creators.some((c) => c.user_id === userId && c.minecraft_username);
  // Several creators ride slowly from right to left. The row is repeated until it
  // is wider than the page, then doubled, so the loop has no visible seam.
  const riding = creators.length > 2 && !still;
  const lap = riding ? Math.ceil(5 / creators.length) : 1;

  async function saveMine(event: FormEvent) {
    event.preventDefault();
    const socials: Record<string, string> = { discord: discord.trim() };
    for (const s of SOCIALS) {
      const value = (links[s.key] ?? "").trim();
      if (value && !socialUrl(value, s.hosts)) { setMessage(`${s.label}: wklej pełny link zaczynający się od https://`); return; }
      socials[s.key] = value;
    }
    const { error } = await db.rpc("tm_save_my_creator_profile", { p_minecraft_username: mc.trim(), p_bio: bio.trim(), p_socials: socials });
    setMessage(error ? error.message : "Twoja karta została zapisana.");
    if (!error) { setEditing(false); await load(); }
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

  async function removeCreator(c: Creator) {
    const name = c.account_nick ?? c.minecraft_username ?? "?";
    if (!window.confirm(`Usunąć ${name} z Trap Creators? Konto i trapy zostaną, zniknie karta i ranga.`)) return;
    const { error } = await db.rpc("tm_remove_creator", { p_user: c.user_id });
    setMessage(error ? error.message : `Usunięto z Trap Creators: ${name}.`);
    if (!error) await load();
  }

  const card = (c: Creator, copy: number) => {
    const skin = skinTexture(c.minecraft_username);
    const file = skinFile(c.minecraft_username);
    const key = `${copy}:${c.user_id}`;
    // Copies only keep the row full while it moves, so keyboards and readers skip them.
    const tab = copy ? -1 : undefined;
    return (
      <article key={key} aria-hidden={copy > 0 || undefined} data-copy={copy > 0 || undefined} className="tm-legend tm-lift text-center">
        <div className="tm-legend-stage flex h-56 items-center justify-center">
          {skin ? <SkinHead skin={skin} label={`Główka skina ${c.minecraft_username}`} /> : <span className="text-7xl">🕸️</span>}
        </div>
        <div className="relative p-5">
          <h2 data-noedit className="tm-legend-title break-words text-2xl font-black">{c.account_nick ?? c.minecraft_username ?? "TrapCreator"}</h2>
          {c.minecraft_username && <p data-noedit className="text-sm text-white/50">MC: {c.minecraft_username}</p>}
          <p data-noedit className="mt-3 whitespace-pre-wrap text-sm text-white/80">{c.bio}</p>
          <div className="mt-3 flex justify-center"><ScoreLine score={scores.creators[c.user_id]} /></div>
          <p className="mt-3 text-sm font-bold text-red-300">Trapów: {counts[c.user_id] ?? 0}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2 text-sm">
            {c.socials?.discord && <span data-noedit className="tm-chip">Discord: {c.socials.discord}</span>}
            {SOCIALS.map((s) => {
              const url = socialUrl(c.socials?.[s.key], s.hosts);
              return url && <a key={s.key} tabIndex={tab} className="tm-chip" href={url} target="_blank" rel="noreferrer nofollow">{s.icon} {s.label}</a>;
            })}
            {file && <a tabIndex={tab} className="tm-chip" href={file} target="_blank" rel="noreferrer">Pobierz skina</a>}
          </div>
          <button type="button" tabIndex={tab} className="tm-ghost mt-4 text-sm" aria-expanded={opened === key} onClick={() => setOpened(opened === key ? "" : key)}>Oceny i opinie</button>
          {manager && <button type="button" tabIndex={tab} className="tm-ghost ml-2 mt-4 text-sm !border-red-500/60 !text-red-300" onClick={() => void removeCreator(c)}>Usuń</button>}
          {opened === key && <div className="mt-3"><Reviews db={db} kind="creator" target={c.user_id} signedIn={!!userId} staff={roles.some((r) => ["admin", "headadmin", "owner"].includes(r))} own={c.user_id === userId} onChange={() => void refreshScores()} /></div>}
        </div>
      </article>
    );
  };

  return (
    <main className="min-h-screen overflow-x-clip px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <TopBar active="/update-1/creators" />
        <header className="tm-legend tm-legend-hero mb-10 px-6 py-16 text-center">
          <h1 className="tm-legend-title mt-3 text-5xl font-black md:text-7xl">TRAP CREATORS</h1>
          <p className="mx-auto mt-4 max-w-2xl text-white/70">Ludzie, którzy budują trapy, które potem łapią wszystkich innych.</p>
          {canEdit && userId && <button type="button" className="tm-btn relative z-10 mt-6" aria-expanded={editing} onClick={() => setEditing(!editing)}>{editing ? "Zwiń" : listed ? "Edytuj swoją kartę" : "＋ Dodaj siebie"}</button>}
        </header>

        {message && <p role="status" className="tm-panel mb-6 p-3">{message}</p>}

        {canEdit && userId && editing && (
          <form onSubmit={saveMine} className="tm-panel mb-10 grid gap-3 p-6 md:grid-cols-2">
            <h2 className="text-2xl font-black md:col-span-2">{creators.some((c) => c.user_id === userId) ? "Twoja karta" : "Dodaj siebie"}</h2>
            <p className="text-sm text-white/70 md:col-span-2">Twoja ranga pozwala dodać własną kartę. Wpisz nick Minecraft, a skin pobierze się automatycznie.</p>
            <input className="tm-input" required minLength={3} maxLength={16} pattern="[A-Za-z0-9_]+" placeholder="Nick Minecraft" value={mc} onChange={(e) => setMc(e.target.value)} />
            <input className="tm-input" maxLength={60} placeholder="Discord" value={discord} onChange={(e) => setDiscord(e.target.value)} />
            {SOCIALS.map((s) => (
              <input key={s.key} className="tm-input" type="url" pattern="https://.*" maxLength={200} placeholder={`${s.icon} ${s.label} (https://…)`}
                value={links[s.key] ?? ""} onChange={(e) => setLinks({ ...links, [s.key]: e.target.value })} />
            ))}
            <textarea className="tm-input md:col-span-2" rows={4} maxLength={500} placeholder="Kilka słów o sobie" value={bio} onChange={(e) => setBio(e.target.value)} />
            <button className="tm-btn justify-self-start">Zapisz</button>
          </form>
        )}

        {creators.length > 2 && <div className="mb-3 flex justify-end"><button type="button" className="tm-chip" onClick={() => { setStill(!still); setOpened(""); }}>{still ? "Włącz przesuwanie" : "Pokaż wszystkich"}</button></div>}
        {riding ? (
          <section className="tm-ride" data-paused={!!opened || undefined}>
            <div className="tm-ride-track" style={{ animationDuration: `${creators.length * lap * 9}s` }}>
              {Array.from({ length: lap * 2 }, (_, copy) => creators.map((c) => card(c, copy)))}
            </div>
          </section>
        ) : (
          <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {creators.map((c) => card(c, 0))}
            {!creators.length && <p className="tm-panel p-8 text-center text-white/60 sm:col-span-2 lg:col-span-3">Jeszcze nikogo tu nie ma.</p>}
          </section>
        )}

        <p className="mt-8 text-center"><a href="/update-1/designers" className="tm-ghost inline-block">Zobacz Trap Designers</a></p>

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

        <p className="mt-8 text-center text-sm text-white/50">Chcesz zostać Trap Creatorem? Otwórz ticket na <a href="https://discord.gg/YPbJNKRJZp" target="_blank" rel="noreferrer">naszym Discordzie</a>.</p>
      </div>
    </main>
  );
}
