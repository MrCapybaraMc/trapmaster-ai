"use client";

import { useCallback, useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import TrapComposer, { type CreatorOption } from "@/components/TrapComposer";
import { createClient } from "@/lib/supabase/client";
import { BUILTIN_SCHEMATICS } from "@/lib/schematics";
import { skinHead } from "@/lib/socials";
import { ANY_SELECTION, ARMORS, FIT_KEYS, SERVERS, TRAP_TYPES, fileSize, safeUrl, trapMatches, variantTexts, type Attachment, type Fit, type Selection, type Trap } from "@/lib/traps";

type Review = { user_id: string; rating: number; body: string };

function toCreators(rows: unknown) {
  return ((rows ?? []) as { user_id: string; account_nick: string | null; minecraft_username: string | null }[])
    .map((c) => ({ user_id: c.user_id, name: c.account_nick ?? c.minecraft_username ?? "TrapCreator", mc: c.minecraft_username }));
}

function youtubeId(url: string) {
  return url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|embed\/))([A-Za-z0-9_-]{11})/)?.[1];
}

function Recording({ url }: { url: string }) {
  const id = youtubeId(url);
  if (id) return <iframe className="aspect-video w-full rounded-xl" src={`https://www.youtube-nocookie.com/embed/${id}`} title="Nagranie" allowFullScreen />;
  if (/\.(mp4|webm)(\?|$)/i.test(url)) return <video className="aspect-video w-full rounded-xl bg-black" src={url} controls preload="metadata" />;
  return <a href={url} target="_blank" rel="noreferrer" className="tm-ghost inline-block">Otwórz nagranie</a>;
}

export default function TrapLibraryPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [userId, setUserId] = useState<string | null>(null);
  const [roles, setRoles] = useState<string[]>([]);
  const [traps, setTraps] = useState<Trap[]>([]);
  const [creators, setCreators] = useState<CreatorOption[]>([]);
  const [selection, setSelection] = useState<Selection>(ANY_SELECTION);
  const [collection, setCollection] = useState<Trap["collection"]>("traps");
  const [search, setSearch] = useState("");
  const [server, setServer] = useState("");
  const [type, setType] = useState("");
  const [composer, setComposer] = useState<{ editing: Trap | null } | null>(null);
  const [reviews, setReviews] = useState<Record<string, Review[]>>({});
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data: auth } = await db.auth.getUser();
    if (!auth.user) {
      setUserId("");
      const { data: open, error: openError } = await db.rpc("tm_public_traps");
      if (openError) setMessage("Nie udało się pobrać trapów: " + openError.message);
      setTraps((open ?? []) as Trap[]);
      const { data: directory } = await db.rpc("tm_creator_directory");
      setCreators(toCreators(directory));
      return;
    }
    setUserId(auth.user.id);
    const [{ data: roleRows }, { data: rows, error }, { data: directory }] = await Promise.all([
      db.from("user_roles").select("role").eq("user_id", auth.user.id),
      db.from("traps").select("*").eq("published", true).order("created_at", { ascending: false }),
      db.rpc("tm_creator_directory"),
    ]);
    setRoles((roleRows ?? []).map((row: { role: string }) => row.role));
    if (error) setMessage("Nie udało się pobrać trapów: " + error.message);
    setTraps((rows ?? []) as Trap[]);
    setCreators(toCreators(directory));
  }, [db]);

  useEffect(() => {
    // Filters chosen in the item picker arrive in the address.
    const query = new URLSearchParams(window.location.search);
    const fit = (key: string): Fit => (query.get(key) === "yes" ? "yes" : query.get(key) === "no" ? "no" : "any");
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelection({ armor: query.get("armor") ?? "", puller: fit("puller"), totems: fit("totems"), feather: fit("feather") });
    void load();
  }, [load]);

  const staff = roles.some((r) => ["admin", "headadmin", "owner"].includes(r));
  const canAdd = staff || roles.includes("trapcreator");

  async function save(blob: Blob, name: string) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function downloadBuiltin(file: string) {
    const { data } = await db.auth.getSession();
    const response = await fetch(`/api/schematics?file=${encodeURIComponent(file)}`, { headers: { Authorization: `Bearer ${data.session?.access_token ?? ""}` } });
    if (!response.ok) { setMessage("Nie udało się pobrać schematu."); return; }
    await save(await response.blob(), file.split("/")[1]);
  }

  async function downloadTrap(trap: Trap) {
    const { error } = await db.rpc("tm_record_trap_download", { p_trap_id: trap.id });
    if (error) { setMessage(error.message); return; }
    if (trap.schematic_path) {
      const { data, error: fileError } = await db.storage.from("trap-schematics").download(trap.schematic_path);
      if (fileError || !data) { setMessage("Nie udało się pobrać pliku."); return; }
      await save(data, trap.schematic_path.split("/").pop()!.replace(/^[0-9a-f-]{36}-/, ""));
    } else if (safeUrl(trap.schematic_url)) {
      window.location.assign(trap.schematic_url!);
    }
  }

  async function downloadFile(trap: Trap, file: Attachment) {
    const { error } = await db.rpc("tm_record_trap_download", { p_trap_id: trap.id });
    if (error) { setMessage(error.message); return; }
    const { data, error: fileError } = await db.storage.from("trap-files").download(file.path);
    if (fileError || !data) { setMessage("Nie udało się pobrać pliku."); return; }
    await save(data, file.name);
  }

  async function showReviews(id: string) {
    const { data } = await db.from("trap_reviews").select("user_id,rating,body").eq("trap_id", id).order("created_at", { ascending: false });
    setReviews((all) => ({ ...all, [id]: (data ?? []) as Review[] }));
  }

  async function rate(id: string) {
    const rating = Number(window.prompt("Ocena 1–10:"));
    if (!Number.isInteger(rating) || rating < 1 || rating > 10) return;
    const body = window.prompt("Krótka opinia (opcjonalnie):") ?? "";
    const { error } = await db.from("trap_reviews").upsert({ trap_id: id, user_id: userId, rating, body }, { onConflict: "trap_id,user_id" });
    setMessage(error ? error.message : "Opinia zapisana.");
    if (!error) await showReviews(id);
  }

  async function favorite(id: string) {
    const { error } = await db.from("trap_favorites").upsert({ trap_id: id, user_id: userId }, { onConflict: "user_id,trap_id", ignoreDuplicates: true });
    setMessage(error ? error.message : "Dodano do ulubionych.");
  }

  async function report(id: string) {
    const details = window.prompt("Co jest nie tak z tym trapem?");
    if (!details?.trim()) return;
    const { error } = await db.from("trap_bug_reports").insert({ trap_id: id, user_id: userId, category: "other", details });
    setMessage(error ? error.message : "Zgłoszenie wysłane.");
  }

  async function remove(id: string) {
    if (!window.confirm("Usunąć ten trap?")) return;
    const { error } = await db.from("traps").delete().eq("id", id);
    setMessage(error ? error.message : "Trap usunięty.");
    if (!error) await load();
  }

  const visible = traps.filter((trap) =>
    trap.collection === collection &&
    trapMatches(trap, selection) &&
    (!server || trap.servers?.includes(server)) &&
    (!type || trap.trap_type === type) &&
    `${trap.title} ${trap.description} ${trap.author_name}`.toLowerCase().includes(search.toLowerCase()));

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <TopBar active="/update-1" />
        <h1 className="text-4xl font-black">Trapy i schematy</h1>
        <p className="mt-2 mb-6 text-white/70">Wszystko za darmo. Do pobierania potrzebne jest tylko konto.</p>

        {userId === null && <p>Sprawdzanie konta…</p>}
        {userId === "" && (
          <div className="tm-panel mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
            <p><strong className="block">Przeglądasz jako gość</strong><span className="text-sm text-white/60">Do pobierania plików i schematów załóż darmowe konto.</span></p>
            <a href="/login" className="tm-btn">Zaloguj się / Załóż konto</a>
          </div>
        )}

        {userId !== null && <>
          {message && <p role="status" className="tm-panel mb-4 p-3">{message}</p>}
          <div className="mb-4 flex flex-wrap gap-2">
            {([["traps", "Trapy"], ["library", "Biblioteka"], ["backup", "Backupy"]] as const).map(([key, label]) => (
              <button key={key} type="button" className="tm-chip" aria-pressed={collection === key} onClick={() => setCollection(key)}>{label}</button>
            ))}
            {canAdd && <button type="button" className="tm-btn ml-auto" onClick={() => setComposer({ editing: null })}>+ Dodaj trap</button>}
          </div>

          {composer && userId && <TrapComposer key={composer.editing?.id ?? "new"} db={db} userId={userId} creators={creators} staff={staff} editing={composer.editing}
            onCancel={() => setComposer(null)} onDone={() => { setComposer(null); setMessage("Zapisano."); void load(); }} />}

          <section className="tm-panel mb-6 grid gap-3 p-4 md:grid-cols-3">
            <input className="tm-input" placeholder="Szukaj…" value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="tm-input" value={selection.armor} onChange={(e) => setSelection({ ...selection, armor: e.target.value })}>
              <option value="">Każda zbroja</option>{ARMORS.map((a) => <option key={a}>{a}</option>)}
            </select>
            {FIT_KEYS.map(([key, label]) => (
              <select key={key} className="tm-input" value={selection[key]} onChange={(e) => setSelection({ ...selection, [key]: e.target.value as Fit })}>
                <option value="any">{label}: dowolnie</option><option value="yes">{label}: tak</option><option value="no">{label}: nie</option>
              </select>
            ))}
            <select className="tm-input" value={server} onChange={(e) => setServer(e.target.value)}><option value="">Każdy serwer</option>{SERVERS.map((s) => <option key={s}>{s}</option>)}</select>
            <select className="tm-input" value={type} onChange={(e) => setType(e.target.value)}><option value="">Każdy typ</option>{TRAP_TYPES.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
          </section>

          <div className="grid gap-5">
            {visible.map((trap) => (
              <article key={trap.id} className="tm-panel p-5">
                <div className="flex items-center gap-3">
                  {(() => {
                    const face = skinHead(creators.find((c) => c.user_id === trap.author_user_id || c.name === trap.author_name)?.mc);
                    return face
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={face} alt="" className="tm-face h-11 w-11" />
                      : <span className="grid h-11 w-11 place-items-center rounded-full bg-red-800 text-lg font-black">{(trap.author_name || "?")[0].toUpperCase()}</span>;
                  })()}
                  <p data-noedit className="text-sm"><strong>{trap.author_name || "TrapMasters"}</strong><span className="block text-white/50">{new Date(trap.created_at).toLocaleString("pl-PL")}</span></p>
                </div>
                <h2 data-noedit className="mt-3 text-2xl font-black">{trap.title}</h2>
                <p data-noedit className="mt-2 whitespace-pre-wrap">{trap.description || trap.summary}</p>
                {variantTexts(trap, selection).map((text, i) => <p key={i} className="mt-3 whitespace-pre-wrap rounded-xl border-l-4 border-red-500 bg-red-950/50 p-3">{text}</p>)}
                {trap.dynamic_description && <p className="mt-2 text-xs text-white/50">Część opisu zależy od wybranych filtrów.</p>}
                {safeUrl(trap.video_url) && <div className="mt-4"><Recording url={trap.video_url!} /></div>}
                {trap.instructions && <details className="mt-3"><summary className="cursor-pointer font-bold">Instrukcja budowy</summary><p className="mt-2 whitespace-pre-wrap text-white/80">{trap.instructions}</p></details>}
                <div className="mt-3 flex flex-wrap gap-2 text-xs">{trap.armor_types?.map((a) => <span key={a} className="tm-chip">{a}</span>)}{trap.servers?.map((s) => <span key={s} className="tm-chip">{s}</span>)}</div>
                {!userId && trap.has_files && <a href="/login" className="tm-ghost mt-4 inline-block">🔒 Zaloguj się, aby pobrać pliki</a>}
                {userId && !!trap.attachments?.length && (
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {trap.attachments.map((file) => (
                      <li key={file.path}>
                        <button type="button" className="tm-ghost tm-lift w-full truncate text-left text-sm" onClick={() => void downloadFile(trap, file)}>
                          📎 {file.name} <span className="text-white/40">{fileSize(file.size)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {userId && <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  {(trap.schematic_path || safeUrl(trap.schematic_url)) && <button type="button" className="tm-btn" onClick={() => void downloadTrap(trap)}>⬇ Pobierz schemat</button>}
                  {safeUrl(trap.extra_video_url) && <a className="tm-ghost" href={trap.extra_video_url!} target="_blank" rel="noreferrer">Dodatkowy film</a>}
                  <button type="button" className="tm-ghost" onClick={() => void favorite(trap.id)}>☆ Ulubione</button>
                  <button type="button" className="tm-ghost" onClick={() => void rate(trap.id)}>Oceń</button>
                  <button type="button" className="tm-ghost" onClick={() => void showReviews(trap.id)}>Opinie</button>
                  <button type="button" className="tm-ghost" onClick={() => void report(trap.id)}>Zgłoś błąd</button>
                  {(staff || (trap.created_by === userId && roles.includes("trapcreator"))) && <button type="button" className="tm-ghost" onClick={() => setComposer({ editing: trap })}>Edytuj</button>}
                  {staff && <button type="button" className="tm-ghost" onClick={() => void remove(trap.id)}>Usuń</button>}
                </div>}
                {reviews[trap.id] && <div className="mt-3 space-y-2 text-sm">
                  {reviews[trap.id].map((r) => <p key={r.user_id} className="rounded-lg bg-black/40 p-2"><strong>{r.rating}/10</strong> {r.body}</p>)}
                  {!reviews[trap.id].length && <p className="text-white/50">Brak opinii.</p>}
                </div>}
              </article>
            ))}
            {!visible.length && <p className="tm-panel p-8 text-center text-white/60">Brak trapów dla tych filtrów.</p>}
          </div>

          {userId && <section className="tm-panel mt-8 p-5">
            <h2 className="text-2xl font-black">Schematy TrapMasters</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {BUILTIN_SCHEMATICS.map((file) => (
                <button key={file} type="button" className="tm-ghost tm-lift text-left text-sm" onClick={() => void downloadBuiltin(file)}>
                  ⬇ {file.split("/")[1].replace(".litematic", "")}
                  <span className="block text-xs text-white/50">{file.split("/")[0]}</span>
                </button>
              ))}
            </div>
          </section>}
        </>}
      </div>
    </main>
  );
}
