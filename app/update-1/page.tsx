"use client";

import { useCallback, useEffect, useState } from "react";
import LikeBar, { BigHeart } from "@/components/LikeBar";
import OpenTraps from "@/components/OpenTraps";
import Reviews, { ScoreLine, useScores } from "@/components/Ratings";
import TopBar from "@/components/TopBar";
import TrapComposer, { type CreatorOption } from "@/components/TrapComposer";
import type { Designer } from "@/components/TrapDesigners";
import { createClient } from "@/lib/supabase/client";
import { pickerClock } from "@/lib/pickerOpens";
import { scanSchematic } from "@/lib/schemScan";
import { skinHead } from "@/lib/socials";
import { ANY_SELECTION, ARMORS, FIT_KEYS, SERVERS, TRAP_TYPES, WHERE, fileSize, safeUrl, trapMatches, variantTexts, type Attachment, type Fit, type Selection, type Trap } from "@/lib/traps";

const SORTS = [["new", "Najnowsze"], ["old", "Najstarsze"], ["best", "Od najlepszych ocen"], ["worst", "Od najgorszych ocen"], ["rated", "Najwięcej ocen"], ["unrated", "Najmniej ocen"], ["downloads", "Najwięcej pobrań"], ["quiet", "Najmniej pobrań"], ["likes", "Najwięcej polubień"], ["name", "Od A do Z"]] as const;
type View = Trap["collection"] | "both";
const VIEWS: [View, string][] = [["traps", "Trapy"], ["library", "Biblioteka"], ["backup", "Backupy"], ["open", "Otwarta biblioteka"], ["both", "Obie biblioteki"]];
const MIN_SCORES = [0, 5, 7, 8, 9];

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
  const [designers, setDesigners] = useState<Designer[]>([]);
  useEffect(() => { void db.rpc("tm_designer_directory").then(({ data }) => setDesigners((data ?? []) as Designer[])); }, [db]);
  const [selection, setSelection] = useState<Selection>(ANY_SELECTION);
  const [collection, setCollection] = useState<View>("traps");
  const [search, setSearch] = useState("");
  // The open library starts together with the trap picker.
  const [closed, setClosed] = useState(false);
  const [server, setServer] = useState("");
  const [type, setType] = useState("");
  const [composer, setComposer] = useState<{ editing: Trap | null } | null>(null);
  const [scores, refreshScores] = useScores(db);
  const [opened, setOpened] = useState("");
  const [sort, setSort] = useState<(typeof SORTS)[number][0]>("new");
  const [minScore, setMinScore] = useState(0);
  const [message, setMessage] = useState("");
  const [liked, setLiked] = useState<string[]>([]);
  const [saved, setSaved] = useState<string[]>([]);
  const [onlySaved, setOnlySaved] = useState(false);
  const [burst, setBurst] = useState({ id: "", n: 0 });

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
    const [{ data: roleRows }, { data: rows, error }, { data: directory }, { data: likeRows }, { data: savedRows }] = await Promise.all([
      db.from("user_roles").select("role").eq("user_id", auth.user.id),
      db.from("traps").select("*").eq("published", true).order("created_at", { ascending: false }),
      db.rpc("tm_creator_directory"),
      db.from("trap_likes").select("trap_id"),
      db.from("trap_favorites").select("trap_id"),
    ]);
    setLiked((likeRows ?? []).map((row: { trap_id: string }) => row.trap_id));
    setSaved((savedRows ?? []).map((row: { trap_id: string }) => row.trap_id));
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
    setSelection({ armor: query.get("armor") ?? "", puller: fit("puller"), totems: fit("totems"), feather: fit("feather"), biome: query.get("biome") ?? "", terrain: query.get("terrain") ?? "", place: query.get("place") ?? "" });
    setOnlySaved(query.get("list") === "saved");
    setSearch(query.get("q") ?? "");
    const view = VIEWS.find(([key]) => key === query.get("c"));
    if (view) setCollection(view[0]);
    setClosed(pickerClock().closed);
    void load();
  }, [load]);

  const staff = roles.some((r) => ["admin", "headadmin", "owner"].includes(r));
  const canAdd = staff || roles.includes("trapcreator");
  const waiting = closed && !canAdd;

  async function save(blob: Blob, name: string) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = name;
    link.click();
    URL.revokeObjectURL(link.href);
  }

  async function downloadTrap(trap: Trap) {
    if (trap.collection === "open" && trap.schematic_path) {
      // Files from strangers are read once more before they reach the disk.
      const { data, error: fileError } = await db.storage.from("open-files").download(trap.schematic_path);
      if (fileError || !data) { setMessage("Nie udało się pobrać pliku."); return; }
      if (!(await scanSchematic(data, trap.schematic_path)).ok) { setMessage("Bot zatrzymał ten plik, bo to nie jest prawdziwy schemat. Zgłoś ten trap."); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
      const { error: countError } = await db.rpc("tm_record_trap_download", { p_trap_id: trap.id });
      if (countError) { setMessage(countError.message); return; }
      await save(data, `${trap.title.replace(/[^\p{L}\p{N} _-]/gu, "").trim() || "trap"}.${trap.schematic_path.split(".").pop()}`);
      return;
    }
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

  // The heart and the bookmark change at once and go back when the database refuses.
  async function mark(table: "trap_likes" | "trap_favorites", id: string, on: boolean) {
    if (!userId) { setMessage("Zaloguj się, aby polubić lub zapisać trap."); window.scrollTo({ top: 0, behavior: "smooth" }); return; }
    const set = table === "trap_likes" ? setLiked : setSaved;
    const put = (now: boolean) => set((list) => (now ? [...new Set([...list, id])] : list.filter((other) => other !== id)));
    put(on);
    const { error } = on
      ? await db.from(table).insert(table === "trap_likes" ? { trap_id: id } : { trap_id: id, user_id: userId })
      : await db.from(table).delete().eq("trap_id", id).eq("user_id", userId);
    // 23505: it was already there, for example from another tab.
    if (error && error.code !== "23505") { put(!on); setMessage(error.message); return; }
    if (table === "trap_likes") void refreshScores();
  }

  // Twice on a trap likes it, as in short videos.
  function twice(event: React.MouseEvent, id: string) {
    if ((event.target as Element).closest("a,button,input,textarea,select,summary,video,iframe,form")) return;
    window.getSelection()?.removeAllRanges();
    if (userId) setBurst({ id, n: burst.n + 1 });
    if (!liked.includes(id)) void mark("trap_likes", id, true);
  }

  async function report(id: string, open: boolean) {
    const details = window.prompt("Co jest nie tak z tym trapem?");
    if (!details?.trim()) return;
    if (open) { const { error } = await db.rpc("tm_report_open_trap", { p_id: id, p_why: details }); setMessage(error ? error.message : "Zgłoszenie wysłane."); return; }
    const { error } = await db.from("trap_bug_reports").insert({ trap_id: id, user_id: userId, category: "other", details });
    setMessage(error ? error.message : "Zgłoszenie wysłane.");
  }

  async function remove(id: string, open: boolean) {
    if (!window.confirm("Usunąć ten trap z biblioteki?")) return;
    const { error } = open ? await db.rpc("tm_delete_open_trap", { p_id: id }) : await db.from("traps").delete().eq("id", id);
    setMessage(error ? error.message : "Trap usunięty.");
    if (!error) await load();
  }

  const visible = traps.filter((trap) =>
    (onlySaved ? saved.includes(trap.id) : collection === "both" ? trap.collection !== "backup" : trap.collection === collection) &&
    !(waiting && trap.collection === "open") &&
    trapMatches(trap, selection) &&
    (!server || trap.servers?.includes(server)) &&
    (!type || trap.trap_type === type) &&
    (!minScore || (scores.traps[trap.id]?.avg ?? 0) >= minScore) &&
    `${trap.title} ${trap.description} ${trap.author_name} ${trap.uploader_name ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()));
  // A few missing votes count as average, the same way the rankings do it.
  const weighted = (id: string) => { const s = scores.traps[id]; return s?.n ? (s.avg * s.n + 5.5 * 3) / (s.n + 3) : 0; };
  if (sort === "best") visible.sort((a, b) => weighted(b.id) - weighted(a.id));
  // Traps nobody has rated yet are neither the best nor the worst.
  if (sort === "worst") visible.sort((a, b) => (weighted(a.id) || 99) - (weighted(b.id) || 99));
  if (sort === "old") visible.sort((a, b) => a.created_at.localeCompare(b.created_at));
  if (sort === "name") visible.sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "unrated") visible.sort((a, b) => (scores.traps[a.id]?.n ?? 0) - (scores.traps[b.id]?.n ?? 0));
  if (sort === "quiet") visible.sort((a, b) => (scores.traps[a.id]?.downloads ?? 0) - (scores.traps[b.id]?.downloads ?? 0));
  if (sort === "rated") visible.sort((a, b) => (scores.traps[b.id]?.n ?? 0) - (scores.traps[a.id]?.n ?? 0));
  if (sort === "downloads") visible.sort((a, b) => (scores.traps[b.id]?.downloads ?? 0) - (scores.traps[a.id]?.downloads ?? 0));

  if (sort === "likes") visible.sort((a, b) => (scores.traps[b.id]?.likes ?? 0) - (scores.traps[a.id]?.likes ?? 0));

  // Traps found by typing feed the "most searched" ranking.
  const foundIds = search.trim().length >= 3 ? visible.slice(0, 5).map((trap) => trap.id).join(",") : "";
  useEffect(() => {
    if (!userId || !foundIds) return;
    const timer = window.setTimeout(() => void db.rpc("tm_log_trap_search", { p_traps: foundIds.split(",") }).then(() => {}), 1500);
    return () => window.clearTimeout(timer);
  }, [db, userId, foundIds]);

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <TopBar active="/update-1" />
        <h1 className="text-4xl font-black">Trapy i schematy</h1>
        <p className="mt-2 mb-6 text-white/70">Do pobierania potrzebne jest tylko konto.</p>

        {userId === null && <p>Sprawdzanie konta…</p>}
        {userId === "" && (
          <div className="tm-panel mb-6 flex flex-wrap items-center justify-between gap-4 p-5">
            <p><strong className="block">Przeglądasz jako gość</strong><span className="text-sm text-white/60">Do pobierania plików i schematów załóż konto.</span></p>
            <a href="/login" className="tm-btn">Zaloguj się / Załóż konto</a>
          </div>
        )}

        {userId !== null && <>
          {message && <p role="status" className="tm-panel mb-4 p-3">{message}</p>}
          <div className="mb-4 flex flex-wrap gap-2">
            {VIEWS.map(([key, label]) => (
              <button key={key} type="button" className="tm-chip" aria-pressed={!onlySaved && collection === key} onClick={() => { setOnlySaved(false); setCollection(key); }}>{label}</button>
            ))}
            {userId && <button type="button" className="tm-chip" aria-pressed={onlySaved} onClick={() => setOnlySaved(true)}>Ulubione</button>}
            {canAdd && <button type="button" className="tm-btn ml-auto" onClick={() => setComposer({ editing: null })}>+ Dodaj trap</button>}
          </div>

          {composer && userId && <TrapComposer key={composer.editing?.id ?? "new"} db={db} userId={userId} creators={creators} designers={designers} staff={staff} editing={composer.editing}
            onCancel={() => setComposer(null)} onDone={() => { setComposer(null); setMessage("Zapisano."); void load(); }} />}

          {!onlySaved && (collection === "open" || collection === "both") && (waiting
            ? <p className="tm-panel mb-6 p-5">Otwarta biblioteka rusza 1 stycznia 2027, godz. 00:00.</p>
            : <>
              <p role="note" className="mb-4 rounded-lg border-2 border-amber-400/60 bg-amber-950/60 p-4 text-amber-100"><strong className="block">Uwaga na trapy z otwartej biblioteki</strong><span>Dodają je gracze, a nie nasi Trap Creators. Mogą nie działać albo wcale nie być trapami. Sprawdź je najpierw na kopii świata.</span></p>
              {collection === "open" && (userId ? <OpenTraps db={db} userId={userId} onAdded={() => void load()} /> : <p className="tm-panel mb-6 p-4">Zaloguj się, aby dodać własny trap.</p>)}
            </>)}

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
            {WHERE.map(([key, , , any, options]) => (
              <select key={key} className="tm-input" value={selection[key]} onChange={(e) => setSelection({ ...selection, [key]: e.target.value })}>
                <option value="">{any}</option>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
              </select>
            ))}
            <select className="tm-input" aria-label="Kolejność" value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>{SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
            <select className="tm-input" aria-label="Minimalna ocena" value={minScore} onChange={(e) => setMinScore(Number(e.target.value))}>{MIN_SCORES.map((n) => n ? <option key={n} value={n}>★ {n}+</option> : <option key={n} value={0}>Każda ocena</option>)}</select>
          </section>

          <div className="grid gap-5">
            {visible.map((trap) => (
              <article key={trap.id} className="tm-panel p-5" onDoubleClick={(e) => twice(e, trap.id)}>
                {burst.id === trap.id && <BigHeart key={burst.n} />}
                <div className="flex items-center gap-3">
                  {(() => {
                    const face = skinHead(designers.find((d) => d.id === trap.designer_id)?.mc ?? creators.find((c) => c.user_id === trap.author_user_id || c.name === trap.author_name)?.mc);
                    return face
                      // eslint-disable-next-line @next/next/no-img-element
                      ? <img src={face} alt="" className="tm-face h-11 w-11" />
                      : <span className="grid h-11 w-11 place-items-center rounded-full bg-red-800 text-lg font-black">{(trap.author_name || "?")[0].toUpperCase()}</span>;
                  })()}
                  <p data-noedit className="text-sm"><strong>{trap.author_name || "TrapMasters"}</strong><span className="block text-white/50">{new Date(trap.created_at).toLocaleString("pl-PL")}</span></p>
                </div>
                {trap.uploader_name && trap.uploader_name !== trap.author_name && <p className="mt-2 text-sm text-white/70"><span>Dodane przez:</span> <strong data-noedit>{trap.uploader_name}</strong></p>}
                {trap.designer_id && <a href="/update-1/designers" className="tm-chip mt-3 inline-block text-xs">Trap Designer</a>}
                {trap.collection === "open" && <span className="tm-chip mt-3 inline-block text-xs">Otwarta biblioteka</span>}
                <h2 data-noedit className="mt-3 text-2xl font-black">{trap.title}</h2>
                <div className="mt-2"><ScoreLine score={scores.traps[trap.id]} /></div>
                <p data-noedit className="mt-3 whitespace-pre-wrap">{trap.description || trap.summary}</p>
                {variantTexts(trap, selection).map((text, i) => <p key={i} className="mt-3 whitespace-pre-wrap rounded-xl border-l-4 border-red-500 bg-red-950/50 p-3">{text}</p>)}
                {trap.dynamic_description && <p className="mt-2 text-xs text-white/50">Część opisu zależy od wybranych filtrów.</p>}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {safeUrl(trap.image_url) && <img src={trap.image_url!} alt="" loading="lazy" className="mt-4 max-h-[32rem] w-full rounded-xl bg-black/40 object-contain" />}
                {safeUrl(trap.video_url) && <div className="mt-4"><Recording url={trap.video_url!} /></div>}
                {trap.instructions && <details className="mt-3"><summary className="cursor-pointer font-bold">Instrukcja budowy</summary><p className="mt-2 whitespace-pre-wrap text-white/80">{trap.instructions}</p></details>}
                <div className="mt-3 flex flex-wrap gap-2 text-xs">{trap.armor_types?.map((a) => <span key={a} className="tm-chip">{a}</span>)}{trap.servers?.filter((s) => SERVERS.some((known) => known === s)).map((s) => <span key={s} className="tm-chip">{s}</span>)}{WHERE.flatMap(([key, column, , , options]) => (trap[column] ?? []).map((v) => <span key={key + v} className="tm-chip">{options.find(([o]) => o === v)?.[1] ?? v}</span>))}</div>
                <LikeBar liked={liked.includes(trap.id)} saved={saved.includes(trap.id)} likes={scores.traps[trap.id]?.likes ?? 0} onLike={() => void mark("trap_likes", trap.id, !liked.includes(trap.id))} onSave={() => void mark("trap_favorites", trap.id, !saved.includes(trap.id))} />
                {!userId && trap.has_files && <a href="/login" className="tm-ghost mt-4 inline-block">Zaloguj się, aby pobrać pliki</a>}
                {userId && !!trap.attachments?.length && (
                  <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                    {trap.attachments.map((file) => (
                      <li key={file.path}>
                        <button type="button" className="tm-ghost tm-lift w-full truncate text-left text-sm" onClick={() => void downloadFile(trap, file)}>
                          {file.name} <span className="text-white/40">{fileSize(file.size)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
                {userId && <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  {(trap.schematic_path || safeUrl(trap.schematic_url)) && <button type="button" className="tm-btn" onClick={() => void downloadTrap(trap)}>Pobierz schemat</button>}
                  {safeUrl(trap.extra_video_url) && <a className="tm-ghost" href={trap.extra_video_url!} target="_blank" rel="noreferrer">Dodatkowy film</a>}
                  <button type="button" className="tm-ghost" onClick={() => void report(trap.id, trap.collection === "open")}>{trap.collection === "open" ? "Zgłoś trap" : "Zgłoś błąd"}</button>
                  {trap.collection !== "open" && (staff || (trap.created_by === userId && roles.includes("trapcreator"))) && <button type="button" className="tm-ghost" onClick={() => setComposer({ editing: trap })}>Edytuj</button>}
                  {staff && <button type="button" className="tm-ghost" onClick={() => void remove(trap.id, trap.collection === "open")}>Usuń</button>}
                </div>}
                <button type="button" className="tm-ghost mt-3 text-sm" aria-expanded={opened === trap.id} onClick={() => setOpened(opened === trap.id ? "" : trap.id)}>Oceny i opinie</button>
                {opened === trap.id && <div className="mt-3"><Reviews db={db} kind="trap" target={trap.id} signedIn={!!userId} staff={staff} own={!!userId && (trap.author_user_id ?? trap.created_by) === userId} onChange={() => void refreshScores()} /></div>}
              </article>
            ))}
            {!visible.length && <p className="tm-panel p-8 text-center text-white/60">{onlySaved && !saved.length ? "Nie masz jeszcze ulubionych trapów." : "Brak trapów dla tych filtrów."}</p>}
          </div>
        </>}
      </div>
    </main>
  );
}
