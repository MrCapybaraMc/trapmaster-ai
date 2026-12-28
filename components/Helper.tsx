"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../lib/supabase/client";
import { say, type HelperKey, type Lang } from "../lib/helperTexts";
import { PICKER_NOTICE, pickerClock } from "../lib/pickerOpens";
import { dictionary } from "../lib/translations";
import BotFace, { BOTS, botAllowed, type Mood } from "./BotFace";
import BotGames, { GAMES, RULES, type Game, type Result } from "./BotGames";
import { Pixels } from "./LampLever";
import Logo from "./Logo";
import { personaLine } from "../lib/personas";
import { DISCORD, SITE_HELP } from "../lib/siteHelp";
import { chatLook, flavour, hasCharacter, ownAnswer, ownLine, personal, type Behaviour, type Place } from "../lib/botBehaviour";
import { ANY_SELECTION, trapMatches, variantTexts, type Selection, type Trap } from "../lib/traps";

// A helper that runs entirely in the browser: it matches the question against the
// site help and the trap library. No outside AI service, no cost, no keys.
// Bots help with the site and search the library; they give no advice about traps.
type Line = { mine?: boolean; text?: string; rule?: Game; key?: HelperKey; turn?: number; links?: [string, string][] };

const PAGES: [RegExp, string, string][] = [
  [/schemat|schematic|pobra|download|herunter|descarg|télécharg|schém|схем|завантаж|trapy|traps|fallen|trampas|pièges|пастк/i, "/update-1", "Trapy"],
  [/designer/i, "/update-1/designers", "Trap Designers"],
  [/creator|twórc|tworc|ersteller|creador|créateur|автор/i, "/update-1/creators", "Trap Creators"],
  [/dobierz|dopasuj|dobór|item|picker|wählen|elegir|choisir|підібр/i, "/trapmaster-ai", "Dobierz trap"],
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
const TOLD_KEY = "trapmasters-chat-told";
const STYLES = [["classic", "Klasyczny"], ["redstone", "Redstone"], ["game", "Czat z gry"], ["book", "Książka"], ["terminal", "Terminal"]];
const SIZES = [["small", "Mały"], ["normal", "Normalny"], ["large", "Duży"]];
const COLORS = ["", "#c22a1c", "#b5651d", "#2f8f3a", "#1f7fb8", "#7a3fc0", "#c0448f"];

// Assistants made by the Owner. The database sends only those this person may use.
type Assistant = { id: string; name: string; description: string; picture: string | null; builtin: string | null; behaviour?: Behaviour; place?: Place; slots?: string[] };
const keyOf = (a: Assistant) => a.builtin ?? `a:${a.id}`;

// Small pictures for the buttons, one square per pixel.
const ICONS = {
  look: ["......##", ".....###", "....###.", "...###..", ".####...", "#####...", "####....", ".##....."],
  back: ["...#....", "..##....", ".###....", "########", "########", ".###....", "..##....", "...#...."],
  close: ["##....##", "###..###", ".######.", "..####..", "..####..", ".######.", "###..###", "##....##"],
  send: ["##......", "#####...", "#######.", "..######", "..######", "#######.", "#####...", "##......"],
  games: ["........", ".######.", "########", "#.####.#", "...##.##", "#.####.#", "##.##.##", "##....##"],
  music: ["...#####", "...#####", "...#...#", "...#...#", "...#...#", ".###.###", "####.###", ".##...#."],
  help: ["..####..", ".##..##.", ".....##.", "....##..", "...##...", "...##...", "........", "...##..."],
};
const Icon = ({ name }: { name: keyof typeof ICONS }) => <span className="tm-icon" aria-hidden="true"><Pixels rows={ICONS[name]} ink={{ "#": "currentColor" }} /></span>;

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
  const [given, setGiven] = useState<Assistant[]>([]);
  // Pictures for moods and games, and music, of the bots of artists.
  const [media, setMedia] = useState<Record<string, Record<string, string>>>({});
  const [playing, setPlaying] = useState(false);
  const [rules, setRules] = useState(false);
  const [editing, setEditing] = useState(false);
  const [rank, setRank] = useState({ creator: false, staff: false });
  const { creator, staff } = rank;
  const [skin, setSkin] = useState("");
  // Talks are kept for the Owner only after this person has read that and pressed OK.
  const [person, setPerson] = useState("");
  const [told, setTold] = useState(false);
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

  const meet = useCallback(async () => { const { data } = await db.rpc("tm_my_assistants"); setGiven((data ?? []) as Assistant[]); }, [db]);

  // Guests get the public list; accounts get the same list the library shows.
  const learn = useCallback(async () => {
    const { data: session } = await db.auth.getSession();
    setRanked(!!session.session);
    setPerson(session.session?.user.id ?? "");
    setTold(localStorage.getItem(TOLD_KEY) === session.session?.user.id);
    await who(session.session?.user.id);
    const { data } = session.session
      ? await db.from("traps").select("*").eq("published", true).order("created_at", { ascending: false })
      : await db.rpc("tm_public_traps");
    // The open library stays closed until its start, also here.
    if (data) traps.current = (data as Trap[]).filter((t) => t.collection !== "backup" && !(t.collection === "open" && pickerClock().closed));
  }, [db, who]);

  useEffect(() => {
    let saved = PLAIN;
    try { saved = { ...PLAIN, ...JSON.parse(localStorage.getItem(LOOK_KEY) ?? "{}") as Partial<Look> }; } catch { /* a broken entry means the plain look */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLook(saved);
    localStorage.removeItem("trapmasters-bot-picture");
    if (saved.bot.startsWith("a:") || BOTS[saved.bot]?.hidden) void meet();
    // The button already needs the rank when a creator's character is saved.
    if (saved.name || saved.bot === "mine" || BOTS[saved.bot]?.creator) void db.auth.getSession().then(({ data }) => who(data.session?.user.id));
  }, [db, who, meet]);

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
    // Pictures can be large, so they come once and not every 30 seconds.
    void meet();
    const timer = window.setInterval(() => void learn(), 30000);
    return () => window.clearInterval(timer);
  }, [open, learn, meet]);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [lines, game, open]);

  const helper = given.find((a) => keyOf(a) === look.bot);
  const bot = helper || botAllowed(look.bot, rank, skin) ? look.bot : "robot";
  const parts = (helper && media[helper.id]) || {};
  const tune = parts[`m_${mood}`] || (mood === "idle" && game ? parts[`m_${game}`] : "") || parts.music || "";
  const musical = Object.keys(parts).some((key) => key === "music" || key.startsWith("m_"));
  const picture = parts[mood] || (mood === "idle" && game ? parts[game] : "") || (helper?.picture ?? "");
  const voice = BOTS[bot] ? bot : "robot";
  const acting = look.persona !== "off";

  const helperId = helper?.slots?.length ? helper.id : "";
  useEffect(() => {
    if (!open || !helperId || media[helperId]) return;
    void db.rpc("tm_bot_media", { p_id: helperId }).then(({ data }) => setMedia((all) => ({ ...all, [helperId]: (data ?? {}) as Record<string, string> })));
  }, [db, open, helperId, media]);

  // Some bots start talking by themselves, at most three times for one opened chat.
  const idle = look.persona !== "off" && !game && !editing ? (helper?.behaviour?.idle ?? []).filter((x) => x.trim()).join("\n") : "";
  useEffect(() => {
    if (!open || !idle) return;
    const list = idle.split("\n");
    let said = 0;
    const timer = window.setInterval(() => { if (document.hidden) return; const text = list[said % list.length]; setLines((all) => [...all, { text }].slice(-40)); if (++said >= 3) window.clearInterval(timer); }, 40000);
    return () => window.clearInterval(timer);
  }, [open, idle]);

  function answer(question: string, noted: Trap[]): Line[] {
    const q = question.toLowerCase();
    // Every bot knows the way to our Discord, whoever made it.
    if (/discord|дискорд|\bdc\b/.test(q)) return [{ key: "here", links: [[DISCORD, "Discord"]] }];
    const own = ownAnswer(helper?.behaviour, question);
    if (own) return [{ text: own }];
    if (bot === "claude" && /kim (ty )?jeste|jeste[śs] (ai|botem|prawdziw|claude|cloude)|who are you|are you (an? )?(ai|real|bot|claude)/.test(q)) return [{ text: lang === "pl" ? "Jestem botem tej strony w stylu Claude'a od Anthropic. Mówię podobnie, ale odpowiadam z gotowych zasad i z biblioteki trapów, a nie z prawdziwego modelu AI." : "I am a bot of this site in the style of Claude by Anthropic. I talk in a similar way, but I answer from prepared rules and the trap library, not from a real AI model." }];
    const small = acting && personal(helper?.behaviour, helper?.name ?? "", helper?.description ?? "", question, turn.current, lang === "pl");
    if (small) return [{ text: small }];
    const about = /na czym polega|zasad|jak (si[eę] )?gra[ćc]|o co chodzi|\brules?\b|how (do i|to) play|regeln|spielregel|reglas|r[eè]gles|regole|правил|kurallar|pravidl|spelregels|reguli|regras/.test(q);
    const wants: [RegExp, Game][] = [[/cztery|czw[óo]rk|4 w rz|connect.?(four|4)|four in|vier gewinnt|conecta 4|puissance 4/, "four"], [/lampy redstone|pami[eę][cć]|memory|simon|lamps/, "lamps"], [/k[óo]łko|krzy[żz]yk|tic.?tac|morpion|tres en raya|хрестик/, "ttt"], [/zagra|\bgra(my|j)?\b|\bgry\b|\bplay\b|\bgames?\b/, "ttt"]];
    const chosenGame = wants.find(([pattern]) => pattern.test(q));
    if (about && (chosenGame || game)) return [{ rule: chosenGame && !/\bgra(my|j)?\b|\bgry\b|\bplay\b|\bgames?\b/.test(q) ? chosenGame[1] : game ?? chosenGame![1] }];
    if (about) return GAMES.map(([key]) => ({ rule: key }));
    if (chosenGame) {
      setMood("idle");
      setGame(chosenGame[1]);
      return [{ key: ranked ? "ranked" : "guest" }];
    }
    if (pickerClock().closed && /dobierz|dopasuj|match.{0,12}trap/.test(q)) return [{ text: tr(PICKER_NOTICE), links: [["/trapmaster-ai", "Dobierz trap"]] }];
    if (q === say(lang, "chipHelp").toLowerCase() || /co (umiesz|potrafisz)|w czym.{0,12}pom|^\s*(help|pomoc|pom[óo][żz])\W*$|what can you do/.test(q)) return [{ key: "help", turn: turn.current }];
    const chosen = selectionFrom(q);
    const named = traps.current.filter((t) => t.title.length > 2 && q.includes(t.title.toLowerCase()));
    if (named.length) {
      return named.slice(0, 2).map((t) => ({ text: [t.title, `${tr("Autor")}: ${t.author_name}`, t.description, ...variantTexts(t, chosen ?? ANY_SELECTION)].join("\n"), links: [[`/update-1?${new URLSearchParams({ c: t.collection, q: t.title })}`, t.title]] }));
    }
    const guide = SITE_HELP.find(({ ask }) => ask.test(q));
    if (guide) return [{ text: dress(tr(guide.text)), links: guide.links }];
    const list = (found: Trap[], href = "/update-1"): Line[] => [{ key: "recommend", turn: turn.current }, ...found.slice(0, 5).map((t) => ({ text: `• ${t.title} (${t.author_name}): ${t.description.slice(0, 160)}` })), { text: `${tr("Trapów:")} ${found.length}`, links: [[href, "Trapy"]] }];
    if (/\bile\b.{0,25}(trap|schem)|how many.{0,20}(trap|schem)/.test(q)) return [{ text: `${tr("Trapów:")} ${traps.current.length}`, links: [["/update-1", "Trapy"]] }];
    if (chosen) {
      // The same traps, in the same order, as the library shows for these filters.
      const fits = traps.current.filter((t) => t.collection === "traps" && trapMatches(t, chosen)), href = `/update-1?${new URLSearchParams(chosen)}`;
      return fits.length ? list(fits, href) : [{ key: "none", links: [[href, "Trapy"]] }];
    }
    if (noted.length) return list(noted);
    const authors = [...new Set(traps.current.map((t) => t.author_name))].filter((a) => a && a.length > 2 && q.includes(a.toLowerCase()));
    if (authors.length) return list(traps.current.filter((t) => authors.includes(t.author_name)), `/update-1?${new URLSearchParams({ c: "both", q: authors[0] })}`);
    const words = q.split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 3 && !/^(trap|schem|poka|szuk|znajd|jaki|kt[óo]r|najl|show|find|search|with|best)/.test(w));
    const titled = traps.current.filter((t) => words.some((w) => t.title.toLowerCase().includes(w)));
    if (titled.length) return list(titled, `/update-1?${new URLSearchParams({ c: "both", q: words.find((w) => titled[0].title.toLowerCase().includes(w))! })}`);
    if (/polec|najleps|jaki trap|co wybra|recommend|suggest|best trap|which trap|empfiehl|recomiend|conseil|порад/.test(q)) return [{ key: "strategy", turn: turn.current, links: [["/update-1", "Trapy"], ["/update-1/stats", "Rankingi"]] }];
    if (/strateg|taktyk|porad|jak (z?łapa|trapowa|budowa)|tip|how to|wie fange|cómo|comment|як/.test(q)) return [{ key: "strategy", turn: turn.current, links: [["/update-1", "Trapy"]] }];
    if (/capybar|kapibar|serwer|server|\bip\b|lifesteal/.test(q)) return [{ key: "capybara", links: [["/capybarasmp", "CapybarasSMP"]] }];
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
    window.setTimeout(() => setMood((now) => (now === "think" ? "talk" : now)), 700);
    window.setTimeout(() => setMood((now) => (now === "talk" ? "idle" : now)), 3500);
    if (ranked) {
      void db.rpc("tm_log_bot_message").then(() => {});
      const said = answers.map((line) => [line.rule ? tr(RULES[line.rule]) : line.key ? talk(line.key, line.turn).replace("Zapadek", name) : line.text ?? "", ...(line.links ?? []).map(([, label]) => `[${label}]`)].filter(Boolean).join(" ")).join("\n");
      if (told) void db.rpc("tm_log_bot_chat", { p_bot: name, p_question: question, p_answer: said.slice(0, 1500) }).then(() => {});
    }
  }

  function finish(result: Result) {
    turn.current++;
    setMood(result === "win" ? "lose" : result === "lose" ? "win" : "idle");
    setLines((all) => [...all, { key: result, turn: turn.current }].slice(-40));
  }

  const tr = (text: string) => dictionary(lang).get(text) ?? text;
  const name = helper?.name || (creator && look.name.trim()) || (acting && voice !== "robot" ? tr(BOTS[voice].name) : say(lang, "title"));
  const behaviour = acting ? helper?.behaviour : undefined;
  const talk = (key: HelperKey, count = 0) => (key === "hello" && (behaviour?.say?.hello || helper?.description)) || ownLine(behaviour, key, lang === "pl") || (behaviour && hasCharacter(behaviour) ? flavour(behaviour, say(lang, key), count, lang === "pl") : "") || (acting && personaLine(voice, lang, key, count)) || say(lang, key);
  const dress = (text: string) => (behaviour && hasCharacter(behaviour) ? flavour(behaviour, text, turn.current, lang === "pl") : text);
  const place = helper?.place?.stand ? helper.place : null;
  // The artist's look shows until this person chooses an own one.
  const art = chatLook(helper?.behaviour?.look);
  const drawn = look.style === "classic" && !look.color;
  const chatStyle = { ...(drawn ? art.vars : {}), ...(look.color ? { "--chat": look.color } : {}) } as React.CSSProperties;
  const face = (key: string, label: string) => (
    <button key={key} type="button" aria-pressed={bot === key} title={tr(label)} className="tm-chip !flex w-[31%] !flex-col !items-center !gap-1 !rounded-xl !px-1 !py-2 text-center !text-[11px]" onClick={() => restyle({ bot: key })}>
      <BotFace bot={key} skin={skin} picture={given.find((a) => keyOf(a) === key)?.picture ?? ""} className="h-12 w-12" />{tr(label)}
    </button>
  );
  const chips = (key: "style" | "size", options: string[][]) => <div className="flex flex-wrap gap-1">{options.map(([value, label]) => <button key={value} type="button" className="tm-chip" aria-pressed={look[key] === value} onClick={() => restyle({ [key]: value })}>{tr(label)}</button>)}</div>;

  return (
    <div data-noedit className="tm-corner fixed bottom-5 left-5 z-[101] text-sm text-white">
      {open && (
        <section className="tm-panel tm-chat relative mb-3 flex flex-col p-3" data-look={(drawn && art.style) || look.style} data-own={drawn ? art.own : undefined} data-size={look.size} style={chatStyle} aria-label={name}>
          <header className="tm-chat-head">
            <span className="tm-move shrink-0" data-move={place ? "none" : art.move}><span className="block" style={art.face}><BotFace bot={bot} skin={skin} picture={picture} mood={mood} className="h-12 w-12" /></span></span>
            <h2 className="min-w-0 flex-1 break-words font-bold leading-tight">{editing ? tr("Wygląd czatu") : name}</h2>
            {musical && <button type="button" className="tm-icon-btn" aria-pressed={playing} aria-label={tr("Muzyka")} title={tr("Muzyka")} onClick={() => setPlaying(!playing)}><Icon name="music" /></button>}
            {playing && tune && <audio key={helper!.id} src={tune} autoPlay loop />}
            <button type="button" className="tm-icon-btn" aria-label={editing ? tr("Wróć do rozmowy") : tr("Wygląd czatu")} title={editing ? tr("Wróć do rozmowy") : tr("Wygląd czatu")} onClick={() => setEditing(!editing)}><Icon name={editing ? "back" : "look"} /></button>
            <button type="button" className="tm-icon-btn" aria-label={tr("Zamknij")} title={tr("Zamknij")} onClick={() => setOpen(false)}><Icon name="close" /></button>
          </header>
          {editing && (
            <div className="tm-chat-body grid flex-1 content-start gap-2 overflow-y-auto">
              <p>{tr("Postać")}</p>
              <div className="flex flex-wrap gap-1">{Object.entries(BOTS).filter(([, b]) => !b.creator && !b.hidden).map(([key, b]) => face(key, b.name))}</div>
              {!!given.length && <><p>{tr("Asystenci")}</p><div className="flex flex-wrap gap-1">{given.map((a) => face(keyOf(a), a.name))}</div></>}
              {creator && <><p>{tr("Tylko dla Trap Creators")}</p><div className="flex flex-wrap gap-1">{Object.entries(BOTS).filter(([, b]) => b.creator).map(([key, b]) => face(key, b.name))}{skin && face("mine", "Mój skin")}</div></>}
              {staff && !creator && <><p>{tr("Tylko dla administracji")}</p><div className="flex flex-wrap gap-1">{Object.entries(BOTS).filter(([, b]) => b.staff).map(([key, b]) => face(key, b.name))}</div></>}
              {creator && <label className="grid gap-1">{tr("Nazwa bota (widzisz ją tylko Ty)")}<input className="tm-input" maxLength={20} value={look.name} placeholder="Zapadek" onChange={(e) => restyle({ name: e.target.value })} /></label>}
              <p>{tr("Charakter postaci")}</p>
              <div className="flex flex-wrap gap-1">{[["on", "Włączony"], ["off", "Wyłączony"]].map(([value, label]) => <button key={value} type="button" className="tm-chip" aria-pressed={look.persona === value} onClick={() => restyle({ persona: value })}>{tr(label)}</button>)}</div>
              <p className="text-xs opacity-70">{tr("Każda postać mówi po swojemu.")}</p>
              <p>{tr("Styl czatu")}</p>{chips("style", STYLES)}
              <p>{tr("Rozmiar czatu")}</p>{chips("size", SIZES)}
              <p>{tr("Kolor moich wiadomości")}</p>
              <div className="flex flex-wrap gap-2">{COLORS.map((color) => <button key={color} type="button" aria-label={color || tr("Jak motyw")} aria-pressed={look.color === color} onClick={() => restyle({ color })} className="h-8 w-8 rounded-lg border-2 border-white/30 aria-pressed:border-white" style={{ background: color || "var(--c800)" }} />)}</div>
              <button type="button" className="tm-ghost justify-self-start" onClick={() => restyle(PLAIN)}>{tr("Przywróć domyślny wygląd")}</button>
            </div>
          )}
          {!editing && <><div className="tm-chat-body flex-1 space-y-2 overflow-y-auto" aria-live="polite">
            <Logo stacked className="tm-chat-logo h-16" />
            {ranked && !told && (
              <div className="tm-bubble tm-chat-told">
                <p>{tr("Rozmowy z botem zapisują się na 30 dni i może je zobaczyć Owner strony.")}</p>
                <button type="button" className="tm-chip mt-2" onClick={() => { localStorage.setItem(TOLD_KEY, person); setTold(true); }}>{tr("OK, rozumiem")}</button>
              </div>
            )}
            {lines.map((line, i) => (
              <div key={i} className="tm-bubble" data-mine={!!line.mine}>
                {line.rule ? <><b>{tr(GAMES.find(([key]) => key === line.rule)![1])}</b>{"\n"}{tr(RULES[line.rule])}</> : line.key ? talk(line.key, line.turn).replace("Zapadek", name) : line.text}
                {line.links?.map(([href, label]) => (
                  <a key={href} href={href} className="tm-chip mr-1 mt-1 inline-block" {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{say(lang, "open")}: {dictionary(lang).get(label) ?? label}</a>
                ))}
              </div>
            ))}
            {game && (
              <div className="tm-game">
                <div className="mb-2 flex flex-wrap gap-1">
                  {GAMES.map(([key, label]) => <button key={key} type="button" className="tm-chip !text-[11px]" aria-pressed={game === key} onClick={() => setGame(key)}>{tr(label)}</button>)}
                </div>
                <button type="button" className="tm-ask" aria-expanded={rules} onClick={() => setRules(!rules)}><Icon name="help" />{tr("Na czym polega ta gra?")}</button>
                {rules && <p className="tm-bubble mb-2 !max-w-full" role="status">{tr(RULES[game])}{!ranked && <> {tr("Do rankingu liczą się tylko gry na zalogowanym koncie.")}</>}</p>}
                <BotGames key={game} game={game} db={db} ranked={ranked} tr={tr} onEnd={finish} onError={(text) => setLines((all) => [...all, { text }])} />
                <a href="/update-1/stats" className="mt-2 inline-block text-xs underline">{tr("Ranking")}</a>
                <button type="button" className="ml-4 text-xs underline" onClick={() => setGame(null)}>{tr("Zamknij grę")}</button>
              </div>
            )}
            <div ref={end} />
          </div>
          {place && <div className="pointer-events-none absolute z-10" aria-hidden="true" style={{ left: `${Math.min(100, Math.max(0, Number(place.x) || 0))}%`, top: `${Math.min(100, Math.max(0, Number(place.y) || 0))}%`, width: Math.min(240, Math.max(40, Number(place.size) || 90)), translate: "-50% -50%" }}><div className="tm-move" data-move={art.move}><div style={art.face}><BotFace bot={bot} skin={skin} picture={picture} mood={mood} className="w-full" /></div></div></div>}
          <div className="tm-chat-foot">
            <div className={lines.length > 1 || game ? "tm-quick" : "tm-quick tm-quick-first"}>
              {(["chipHelp", "chipWhere", "chipTrap"] as const).map((key) => (
                <button key={key} type="button" className="tm-chip shrink-0" onClick={() => void ask(say(lang, key))}>{say(lang, key)}</button>
              ))}
              <button type="button" className="tm-chip shrink-0" aria-pressed={!!game} onClick={() => { setMood("idle"); setGame(game ? null : "ttt"); }}><Icon name="games" />{tr("Gry")}</button>
            </div>
            <form className="flex gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); void ask(input); }}>
              <input className="tm-input" maxLength={300} value={input} aria-label={say(lang, "input")} placeholder={say(lang, "input")} onChange={(e) => { setInput(e.target.value); setMood(e.target.value ? "write" : "idle"); }} />
              <button className="tm-btn !px-4" aria-label={say(lang, "send")} title={say(lang, "send")}><Icon name="send" /></button>
            </form>
          </div></>}
        </section>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={name} title={name} className="tm-bot-button"><BotFace bot={bot} skin={skin} picture={picture} mood={mood} /></button>
    </div>
  );
}
