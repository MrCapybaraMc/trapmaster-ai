"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../lib/supabase/client";
import { say, type HelperKey, type Lang } from "../lib/helperTexts";
import { BUILTIN_SCHEMATICS } from "../lib/schematics";
import { dictionary } from "../lib/translations";
import BotFace, { BOTS, botAllowed, type Mood } from "./BotFace";
import BotGames, { GAMES, type Game, type Result } from "./BotGames";
import Logo from "./Logo";
import { likedFirst, personaLine } from "../lib/personas";
import { ANY_SELECTION, trapMatches, variantTexts, type Selection, type Trap } from "../lib/traps";

// A helper that runs entirely in the browser: it matches the question against the
// site map and the published traps. No outside AI service, no cost, no keys.
type Line = { mine?: boolean; text?: string; key?: HelperKey; turn?: number; links?: [string, string][] };

const PAGES: [RegExp, string, string][] = [
  [/schemat|schematic|pobra|download|herunter|descarg|télécharg|schém|схем|завантаж|trapy|traps|fallen|trampas|pièges|пастк/i, "/update-1", "Trapy"],
  [/creator|twórc|tworc|ersteller|creador|créateur|автор/i, "/update-1/creators", "Trap Creators"],
  [/dobierz|dobór|item|picker|wählen|elegir|choisir|підібр/i, "/trapmaster", "Dobierz trap"],
  [/konto|account|profil|cuenta|compte|акаунт|avatar|nick/i, "/account", "Konto"],
  [/logow|zaloguj|rejestr|log ?in|sign ?up|anmeld|sesión|connexion|увійти/i, "/login", "Zaloguj się"],
  [/forum|społecz|spolecz|community|propozyc|współpr|comunidad|спільнот/i, "/update-1/community", "Społeczność"],
  [/opini|ocen|rate|review|bewert|відгук/i, "/update-1/opinions", "Opinie"],
  [/ranking|statyst|stats|statist|статист/i, "/update-1/stats", "Statystyki"],
  [/ogłosz|oglosz|announce|ankünd|anunci|annonce|оголош/i, "/ogloszenia", "Ogłoszenia"],
  [/aktualiz|update|nowo|novedad|оновл/i, "/aktualizacje", "Aktualizacje"],
];

const BIOME_WORDS: [RegExp, string][] = [
  [/pustyn|desert|wüste|desierto|désert/, "desert"], [/równin|rownin|plains/, "plains"], [/tajg|taiga/, "taiga"], [/śnie|snieg|snow/, "snow"], [/sawann|savanna/, "savanna"],
  [/dżungl|dzungl|jungle/, "jungle"], [/bagn|swamp/, "swamp"], [/badland/, "badlands"], [/wiśni|cherry/, "cherry"], [/ocean/, "ocean"], [/jaskini|cave/, "caves"], [/nether(?!it)/, "nether"], [/\bend(u|zie)?\b/, "end"], [/\blas(ie|u)?\b|forest/, "forest"],
];

function selectionFrom(q: string): Selection | null {
  const s = { ...ANY_SELECTION };
  let found = false;
  if (/netheri|незерит/.test(q)) { s.armor = "Netherite 4/3"; found = true; }
  else if (/(diax|diament|diamond|diamant|алмаз)/.test(q)) { s.armor = /(bez|without|ohne|sin|sans|без).{0,6}(ench|зач)/.test(q) ? "Diax bez enchantów" : "Diax zbroja 4/3"; found = true; }
  const flag = (word: string) => !new RegExp(`(bez|brak|no |without|ohne|keine?|sin|sans|без)\\s*\\S{0,3}(${word})`).test(q);
  if (/totem|tótem|тотем/.test(q)) { s.totems = flag("totem|tótem|тотем") ? "yes" : "no"; found = true; }
  if (/puller/.test(q)) { s.puller = flag("puller") ? "yes" : "no"; found = true; }
  if (/feather|piór|pior|federfall|pluma|chute/.test(q)) { s.feather = flag("feather|piór|pior|federfall|pluma|chute") ? "yes" : "no"; found = true; }
  const biome = BIOME_WORDS.find(([pattern]) => pattern.test(q));
  if (biome) { s.biome = biome[1]; found = true; }
  return found ? s : null;
}

// How the chat looks. Kept in this browser only, so nobody else sees it.
type Look = { bot: string; name: string; style: string; size: string; color: string; persona: string };
const PLAIN: Look = { bot: "robot", name: "", style: "classic", size: "normal", color: "", persona: "on" };
const LOOK_KEY = "trapmasters-bot";
const PICTURE_KEY = "trapmasters-bot-picture";
const STYLES = [["classic", "Klasyczny"], ["redstone", "Redstone"], ["game", "Czat z gry"], ["book", "Książka"], ["terminal", "Terminal"]];
const SIZES = [["small", "Mały"], ["normal", "Normalny"], ["large", "Duży"]];
const COLORS = ["", "#c22a1c", "#b5651d", "#2f8f3a", "#1f7fb8", "#7a3fc0", "#c0448f"];

export default function Helper() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("en");
  const [, redraw] = useState(0);
  const [input, setInput] = useState("");
  const [lines, setLines] = useState<Line[]>([{ key: "hello" }]);
  const [game, setGame] = useState<Game | null>(null);
  const turn = useRef(0);
  const [mood, setMood] = useState<Mood>("idle");
  const [ranked, setRanked] = useState(false);
  const [look, setLook] = useState<Look>(PLAIN);
  const [picture, setPicture] = useState("");
  const [pictureNote, setPictureNote] = useState("");
  const [editing, setEditing] = useState(false);
  const [rank, setRank] = useState({ creator: false, staff: false });
  const { creator, staff } = rank;
  const [skin, setSkin] = useState("");
  const traps = useRef<Trap[]>([]);
  const end = useRef<HTMLDivElement>(null);

  // Names and the special characters belong to Trap Creators, three of them also
  // to the staff, so the rank is checked here and the look falls back to the robot without it.
  const who = useCallback(async (id: string | undefined) => {
    if (!id) { setRank({ creator: false, staff: false }); return; }
    const { data } = await db.from("user_roles").select("role").eq("user_id", id);
    const roles = (data ?? []).map((row: { role: string }) => row.role);
    const allowed = roles.some((r) => r === "trapcreator" || r === "owner");
    setRank({ creator: allowed, staff: roles.some((r) => ["owner", "headadmin", "admin"].includes(r)) });
    if (!allowed) return;
    const { data: card } = await db.from("creator_profiles").select("minecraft_username").eq("user_id", id).maybeSingle();
    setSkin(card?.minecraft_username ?? "");
  }, [db]);

  // Guests get the public list; accounts get the same list the library shows.
  const learn = useCallback(async () => {
    const { data: session } = await db.auth.getSession();
    setRanked(!!session.session);
    await who(session.session?.user.id);
    const { data } = session.session
      ? await db.from("traps").select("*").eq("published", true).order("created_at", { ascending: false })
      : await db.rpc("tm_public_traps");
    if (data) traps.current = data as Trap[];
  }, [db, who]);

  useEffect(() => {
    let saved = PLAIN;
    try { saved = { ...PLAIN, ...JSON.parse(localStorage.getItem(LOOK_KEY) ?? "{}") as Partial<Look> }; } catch { /* a broken entry means the plain look */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLook(saved);
    setPicture(localStorage.getItem(PICTURE_KEY) ?? "");
    // The button already needs the rank when a creator's character is saved.
    if (saved.name || saved.bot === "mine" || BOTS[saved.bot]?.creator) void db.auth.getSession().then(({ data }) => who(data.session?.user.id));
  }, [db, who]);

  // The picture is made small and never leaves this browser.
  async function pickPicture(file: File | undefined) {
    if (!file) return;
    try {
      const image = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 192;
      const side = Math.min(image.width, image.height);
      canvas.getContext("2d")!.drawImage(image, (image.width - side) / 2, 0, side, side, 0, 0, 192, 192);
      const next = canvas.toDataURL("image/webp", 0.9);
      localStorage.setItem(PICTURE_KEY, next);
      setPicture(next);
    } catch { setPictureNote("Nie udało się wczytać obrazka."); return; }
    setPictureNote("");
  }

  function restyle(part: Partial<Look>) {
    const next = { ...look, ...part };
    setLook(next);
    localStorage.setItem(LOOK_KEY, JSON.stringify(next));
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLang((localStorage.getItem("trapmasters-language") ?? "en") as Lang);
    const onLanguage = (event: Event) => setLang((event as CustomEvent<Lang>).detail);
    // The words arrive a moment after the choice, so draw again when they do.
    const onReady = () => redraw((n) => n + 1);
    window.addEventListener("trapmasters-language-change", onLanguage);
    window.addEventListener("trapmasters-language-ready", onReady);
    return () => { window.removeEventListener("trapmasters-language-change", onLanguage); window.removeEventListener("trapmasters-language-ready", onReady); };
  }, []);

  // While the chat is open, newly published traps are picked up every 30 seconds.
  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void learn();
    const timer = window.setInterval(() => void learn(), 30000);
    return () => window.clearInterval(timer);
  }, [open, learn]);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [lines, game, open]);

  const bot = botAllowed(look.bot, rank, skin) ? look.bot : "robot";
  const voice = bot === "mine" ? "robot" : bot;

  function answer(question: string, noted: Trap[]): Line[] {
    const q = question.toLowerCase();
    const wants: [RegExp, Game][] = [[/cztery|czw[óo]rk|4 w rz|connect.?(four|4)|four in|vier gewinnt|conecta 4|puissance 4/, "four"], [/lampy redstone|pami[eę][cć]|memory|simon|lamps/, "lamps"], [/k[óo]łko|krzy[żz]yk|tic.?tac|morpion|tres en raya|хрестик/, "ttt"], [/zagra|\bgra(my|j)?\b|\bgry\b|\bplay\b|\bgames?\b/, "ttt"]];
    const chosenGame = wants.find(([pattern]) => pattern.test(q));
    if (chosenGame) {
      setMood("idle");
      setGame(chosenGame[1]);
      return [{ key: ranked ? "ranked" : "guest" }];
    }
    const out: Line[] = [];
    const chosen = selectionFrom(q);
    const named = traps.current.filter((t) => t.title.length > 2 && q.includes(t.title.toLowerCase()));
    if (named.length) {
      return named.slice(0, 2).map((t) => ({ text: [t.title, t.description, ...variantTexts(t, chosen ?? ANY_SELECTION)].join("\n"), links: [["/update-1", "Trapy"]] }));
    }
    if (chosen) {
      if (chosen.totems === "yes") out.push({ key: "totems" });
      if (chosen.armor.startsWith("Netherite")) out.push({ key: "netherite" });
      if (chosen.feather === "yes") out.push({ key: "feather" });
      // Traps whose hidden note fits come first, then what this character likes.
      const fits = likedFirst(bot, traps.current.filter((t) => t.collection === "traps" && trapMatches(t, chosen)));
      const fit = [...fits.filter((t) => noted.includes(t)), ...fits.filter((t) => !noted.includes(t))].slice(0, 3);
      const query = new URLSearchParams(chosen).toString();
      if (fit.length) {
        out.push({ key: "recommend" });
        fit.forEach((t) => out.push({ text: `• ${t.title}: ${[t.description, ...variantTexts(t, chosen)].join(" ").slice(0, 220)}` }));
        out.push({ links: [[`/update-1?${query}`, "Trapy"]] });
      } else out.push({ key: "none", links: [[`/update-1?${query}`, "Trapy"]] });
      return out;
    }
    const list = (found: Trap[]): Line[] => [{ key: "recommend", turn: turn.current }, ...found.slice(0, 3).map((t) => ({ text: `• ${t.title}: ${t.description.slice(0, 220)}` })), { links: [["/update-1", "Trapy"]] }];
    if (noted.length) return list(noted);
    if (/polec|najleps|jaki trap|co wybra|recommend|suggest|best trap|which trap|empfiehl|recomiend|conseil|порад/.test(q) && traps.current.length) return [...list(likedFirst(bot, traps.current.filter((t) => t.collection === "traps"))), { key: "strategy", turn: turn.current }];
    if (/strateg|taktyk|porad|jak (z?łapa|trapowa|budowa)|tip|how to|wie fange|cómo|comment|як/.test(q)) return [{ key: "strategy", turn: turn.current }];
    if (/capybar|kapibar|serwer|server|\bip\b|lifesteal/.test(q)) return [{ key: "capybara", links: [["/capybarasmp", "CapybarasSMP"]] }];
    if (/discord|dc\b/.test(q)) return [{ key: "here", links: [["https://discord.gg/sJaBPzx36", "Discord TrapMasters"], ["https://discord.gg/YPbJNKRJZp", "Discord CapybarasSMP"]] }];
    if (/ustawie|motyw|kolor|język|jezyk|czcion|setting|theme|language|einstell|ajustes|réglage|налаштув/.test(q)) return [{ text: "⚙️ ↘" }];
    const railgun = /railgun|piston|webtrap|pizza|dripstone|voodoo/.exec(q);
    if (railgun) {
      const files = BUILTIN_SCHEMATICS.filter((f) => f.toLowerCase().includes(railgun[0])).map((f) => "• " + f.split("/")[1].replace(".litematic", ""));
      if (files.length) return [{ text: files.join("\n"), links: [["/update-1", "Trapy"]] }];
    }
    const pages = PAGES.filter(([pattern]) => pattern.test(q)).slice(0, 3).map(([, href, label]) => [href, label] as [string, string]);
    return pages.length ? [{ key: "here", links: pages }] : [{ key: "unknown" }];
  }

  async function ask(text: string) {
    const question = text.trim();
    if (!question) return;
    turn.current++;
    setLines((all) => [...all, { mine: true, text: question }].slice(-40));
    setInput("");
    setMood("think");
    // The database compares the question with the hidden notes and sends back only ids.
    const { data } = await db.rpc("tm_bot_find_traps", { p_question: question });
    const noted = ((data ?? []) as { trap_id: string }[]).flatMap(({ trap_id }) => traps.current.filter((t) => t.id === trap_id));
    const answers = answer(question, noted);
    setLines((all) => [...all, ...answers].slice(-40));
    window.setTimeout(() => setMood((now) => (now === "think" ? "idle" : now)), 700);
    if (ranked) void db.rpc("tm_log_bot_message").then(() => {});
  }

  function finish(result: Result) {
    turn.current++;
    setMood(result === "win" ? "lose" : result === "lose" ? "win" : "idle");
    setLines((all) => [...all, { key: result, turn: turn.current }].slice(-40));
  }

  const tr = (text: string) => dictionary(lang).get(text) ?? text;
  const acting = look.persona !== "off";
  const name = (creator && look.name.trim()) || (acting && voice !== "robot" ? tr(BOTS[voice].name) : say(lang, "title"));
  const talk = (key: HelperKey, count = 0) => (acting && personaLine(voice, lang, key, count)) || say(lang, key);
  const face = (key: string, label: string) => (
    <button key={key} type="button" aria-pressed={bot === key} title={tr(label)} className="tm-chip !flex w-[31%] !flex-col !items-center !gap-1 !rounded-xl !px-1 !py-2 text-center !text-[11px]" onClick={() => restyle({ bot: key })}>
      <BotFace bot={key} skin={skin} picture={picture} className="h-11 w-11" />{tr(label)}
    </button>
  );
  const chips = (key: "style" | "size", options: string[][]) => <div className="flex flex-wrap gap-1">{options.map(([value, label]) => <button key={value} type="button" className="tm-chip" aria-pressed={look[key] === value} onClick={() => restyle({ [key]: value })}>{tr(label)}</button>)}</div>;

  return (
    <div data-noedit className="tm-corner fixed bottom-5 left-5 z-[101] text-sm text-white">
      {open && (
        <section className="tm-panel tm-chat relative mb-3 flex flex-col p-3" data-look={look.style} data-size={look.size} style={look.color ? { "--chat": look.color } as React.CSSProperties : undefined} aria-label={name}>
          <Logo stacked className="tm-chat-logo h-20" />
          <header className="mb-2 flex items-center justify-between">
            <div className="flex items-center gap-2"><BotFace bot={bot} skin={skin} picture={picture} mood={mood} className="h-11 w-11" /><h2 className="break-all font-bold">{name}</h2></div>
            <div className="flex gap-1"><button type="button" className="tm-ghost !px-3" aria-pressed={editing} aria-label={tr("Wygląd czatu")} title={tr("Wygląd czatu")} onClick={() => setEditing(!editing)}>🎨</button><button type="button" className="tm-ghost !px-3" aria-label="✕" onClick={() => setOpen(false)}>✕</button></div>
          </header>
          {editing && (
            <div className="grid flex-1 content-start gap-2 overflow-y-auto pr-1">
              <p>{tr("Postać")}</p>
              <div className="flex flex-wrap gap-1">{Object.entries(BOTS).filter(([, b]) => !b.creator).map(([key, b]) => face(key, b.name))}</div>
              {creator && <><p>{tr("Tylko dla Trap Creators")}</p><div className="flex flex-wrap gap-1">{Object.entries(BOTS).filter(([, b]) => b.creator).map(([key, b]) => face(key, b.name))}{skin && face("mine", "Mój skin")}</div></>}
              {staff && !creator && <><p>{tr("Tylko dla administracji")}</p><div className="flex flex-wrap gap-1">{Object.entries(BOTS).filter(([, b]) => b.staff).map(([key, b]) => face(key, b.name))}</div></>}
              {creator && <label className="grid gap-1">{tr("Nazwa bota (widzisz ją tylko Ty)")}<input className="tm-input" maxLength={20} value={look.name} placeholder="Zapadek" onChange={(e) => restyle({ name: e.target.value })} /></label>}
              {bot === "soul" && <div className="grid gap-1"><p>{tr("Własny obrazek tej postaci (widzisz go tylko Ty)")}</p><input type="file" accept="image/png,image/jpeg,image/webp" className="w-full text-xs" onChange={(e) => void pickPicture(e.target.files?.[0])} />{pictureNote && <p role="alert">{tr(pictureNote)}</p>}{picture && <button type="button" className="tm-chip justify-self-start" onClick={() => { localStorage.removeItem(PICTURE_KEY); setPicture(""); }}>{tr("Usuń obrazek")}</button>}</div>}
              <p>{tr("Charakter postaci")}</p>
              <div className="flex flex-wrap gap-1">{[["on", "Włączony"], ["off", "Wyłączony"]].map(([value, label]) => <button key={value} type="button" className="tm-chip" aria-pressed={look.persona === value} onClick={() => restyle({ persona: value })}>{tr(label)}</button>)}</div>
              <p className="text-xs opacity-70">{tr("Każda postać mówi po swojemu i poleca inne trapy.")}</p>
              <p>{tr("Styl czatu")}</p>{chips("style", STYLES)}
              <p>{tr("Rozmiar czatu")}</p>{chips("size", SIZES)}
              <p>{tr("Kolor moich wiadomości")}</p>
              <div className="flex flex-wrap gap-2">{COLORS.map((color) => <button key={color} type="button" aria-label={color || tr("Jak motyw")} aria-pressed={look.color === color} onClick={() => restyle({ color })} className="h-8 w-8 rounded-lg border-2 border-white/30 aria-pressed:border-white" style={{ background: color || "var(--c800)" }} />)}</div>
              <button type="button" className="tm-ghost justify-self-start" onClick={() => restyle(PLAIN)}>{tr("Przywróć domyślny wygląd")}</button>
            </div>
          )}
          {!editing && <><div className="flex-1 space-y-2 overflow-y-auto pr-1" aria-live="polite">
            {lines.map((line, i) => (
              <div key={i} className="tm-bubble" data-mine={!!line.mine}>
                {line.key ? talk(line.key, line.turn).replace("Zapadek", name) : line.text}
                {line.links?.map(([href, label]) => (
                  <a key={href} href={href} className="tm-chip mr-1 mt-1 inline-block" {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{say(lang, "open")}: {dictionary(lang).get(label) ?? label}</a>
                ))}
              </div>
            ))}
            {game && (
              <div className="tm-game">
                <div className="mb-2 flex flex-wrap gap-1">
                  {GAMES.map(([key, icon, label]) => <button key={key} type="button" className="tm-chip !text-[11px]" aria-pressed={game === key} onClick={() => setGame(key)}>{icon} {tr(label)}</button>)}
                  <button type="button" className="tm-chip !text-[11px]" aria-label={tr("Zamknij grę")} onClick={() => setGame(null)}>✕</button>
                </div>
                <BotGames key={game} game={game} db={db} ranked={ranked} tr={tr} onEnd={finish} onError={(text) => setLines((all) => [...all, { text }])} />
                <a href="/update-1/stats" className="mt-2 inline-block text-xs underline">🏆 {tr("Ranking")}</a>
              </div>
            )}
            <div ref={end} />
          </div>
          <div className="my-2 flex shrink-0 gap-1 overflow-x-auto pb-1">
            <button type="button" className="tm-chip shrink-0 !text-[11px]" aria-pressed={!!game} onClick={() => { setMood("idle"); setGame(game ? null : "ttt"); }}>🎮 {tr("Gry")}</button>
            {(["chipWhere", "chipTrap", "chipStrategy"] as const).map((key) => (
              <button key={key} type="button" className="tm-chip shrink-0 !text-[11px]" onClick={() => void ask(say(lang, key))}>{say(lang, key)}</button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(input); }}>
            <input className="tm-input" maxLength={300} value={input} placeholder={say(lang, "input")} onChange={(e) => setInput(e.target.value)} />
            <button className="tm-btn">{say(lang, "send")}</button>
          </form></>}
        </section>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={name} title={name} className="tm-bot-button"><BotFace bot={bot} skin={skin} picture={picture} mood={mood} /></button>
    </div>
  );
}
