"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../lib/supabase/client";
import { LANGUAGES } from "../lib/translations";
import { SOUNDS, playSound } from "../lib/sounds";
import LampLever from "./LampLever";
import { LaunchControl } from "./Launch";
import { artistCss, loadArtistStyle, styleTheme, type Extra } from "../lib/artistStyle";

type Looks = typeof import("../lib/themes");
const loadLooks = () => import("../lib/themes");

const KEYS = {
  language: "trapmasters-language", theme: "trapmasters-theme", mode: "trapmasters-mode", accent: "trapmasters-accent", font: "trapmasters-font",
  text: "trapmasters-text", panels: "trapmasters-panels", corners: "trapmasters-corners", motion: "trapmasters-motion", perf: "trapmasters-perf", cursor: "trapmasters-cursor",
  dripstones: "trapmasters-effects", dripkind: "trapmasters-dripkind", drip: "trapmasters-drip", cobwebs: "trapmasters-cobwebs", vines: "trapmasters-vines", lanterns: "trapmasters-lanterns", snow: "trapmasters-snow", petals: "trapmasters-petals", fireflies: "trapmasters-fireflies", torchkind: "trapmasters-torchkind", travel: "trapmasters-travel", torches: "trapmasters-torches", lava: "trapmasters-lava", embers: "trapmasters-embers",
  sound: "trapmasters_music_enabled", sfx: "trapmasters-sfx", click: "trapmasters-click", volume: "trapmasters-volume",
} as const;
type Key = keyof typeof KEYS;
type Prefs = Record<Key, string>;

const DEFAULTS: Prefs = {
  language: "en", theme: "red", mode: "dark", accent: "red", font: "pixel", text: "normal", panels: "solid", corners: "round", motion: "on", perf: "normal", cursor: "none",
  dripstones: "on", dripkind: "stone", drip: "corners", cobwebs: "off", vines: "off", lanterns: "off", snow: "off", petals: "off", fireflies: "off", torchkind: "fire", travel: "hatch", torches: "off", lava: "on", embers: "on", sound: "false", sfx: "on", click: "click", volume: "60",
};
const ATTRIBUTES: Key[] = ["theme", "mode", "accent", "font", "text", "panels", "corners", "motion", "perf", "dripstones", "dripkind", "drip", "cobwebs", "vines", "lanterns", "snow", "petals", "fireflies", "torchkind", "travel", "torches", "lava", "embers"];

type Option = [string, string];
// Details of a decoration or sound are shown only while it is on.
const NEEDS: Partial<Record<Key, Key>> = { dripkind: "dripstones", drip: "dripstones", torchkind: "torches", click: "sfx" };
const SHOW: Option[] = [["on", "Pokaż"], ["off", "Ukryj"]];
const SWITCH: Option[] = [["on", "Włączone"], ["off", "Wyłączone"]];
const TABS: [string, [Key, string, Option[]][]][] = [
  ["Style", [
    ["perf", "Słaby komputer", [["normal", "Pełny wygląd"], ["low", "Najprostszy, bez lagów"]]],
  ]],
  ["Wygląd", [
    ["accent", "Kolor nagłówków", [["red", "Jak motyw"], ["bone", "Kość"], ["gold", "Złoty"], ["white", "Biały"]]],
    ["panels", "Styl okienek", [["solid", "Pełne"], ["glass", "Szkło"], ["stone", "Kamień"]]],
    ["corners", "Rogi", [["round", "Zaokrąglone"], ["square", "Kwadratowe"]]],
    ["font", "Czcionka", [["pixel", "Pikselowa"], ["retro", "Retro 8-bit"], ["terminal", "Terminal"], ["round", "Zaokrąglona"], ["gothic", "Gotycka"], ["code", "Kod"], ["plain", "Zwykła"]]],
    ["text", "Rozmiar tekstu", [["normal", "Normalny"], ["large", "Duży"]]],
    ["motion", "Animacje", SWITCH],
    ["travel", "Przejścia między stronami", [["hatch", "Zapadnia"], ["portal", "Portal"], ["slide", "Przesunięcie"], ["fade", "Zanikanie"], ["off", "Bez przejść"]]],
  ]],
  ["Ozdoby", [
    ["dripstones", "Dripstone", SHOW],
    ["dripkind", "Rodzaj dripstone", [["stone", "Zwykły"], ["ice", "Sople lodu"], ["amethyst", "Ametyst"], ["magma", "Magma"], ["sculk", "Sculk"], ["copper", "Miedź"], ["quartz", "Kwarc"]]],
    ["drip", "Układ dripstone", [["corners", "Rogi"], ["ceiling", "Cały sufit"], ["pillars", "Filary"]]],
    ["cobwebs", "Pajęczyny", SHOW],
    ["torches", "Pochodnie", SHOW],
    ["torchkind", "Rodzaj ognia", [["fire", "Zwykły"], ["soul", "Ogień dusz"], ["redstone", "Redstone"]]],
    ["lanterns", "Latarnie", SHOW],
    ["vines", "Pnącza", SHOW],
    ["lava", "Kapiąca lawa", SHOW],
    ["embers", "Iskry", SHOW],
    ["fireflies", "Świetliki", SHOW],
    ["snow", "Śnieg", SHOW],
    ["petals", "Płatki wiśni", SHOW],
  ]],
  ["Kursor", []],
  ["Dźwięk i język", [
    ["language", "Język / Language", LANGUAGES.map(([v, t]) => [v, t] as Option)],
    ["sfx", "Dźwięki kliknięć", SWITCH],
    ["click", "Dźwięk kliknięcia", SOUNDS],
    ["sound", "Muzyka", [["true", "Włączona"], ["false", "Wyłączona"]]],
  ]],
];

function useClickSounds(enabled: boolean, volume: number, kind: string) {
  const audio = useRef<AudioContext | null>(null);
  const play = useCallback((which: string) => {
    if (!volume) return;
    const context = (audio.current ??= new AudioContext());
    void context.resume();
    playSound(context, which, volume);
  }, [volume]);
  useEffect(() => {
    document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((m) => { m.volume = volume; });
    const onPlay = (event: Event) => { (event.target as HTMLMediaElement).volume = volume; };
    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element).closest("button,a,summary,[role=button]");
      // Choosing a sound plays that sound instead.
      if (enabled && target && !target.closest("[data-quiet]")) play(target.classList.contains("tm-lamp") ? "lever" : kind);
    };
    document.addEventListener("play", onPlay, true);
    document.addEventListener("click", onClick, true);
    return () => { document.removeEventListener("play", onPlay, true); document.removeEventListener("click", onClick, true); };
  }, [enabled, volume, kind, play]);
  return play;
}

const GEAR = ["....###....", ".##.###.##.", ".#########.", "..##...##..", "###.....###", "###.....###", "###.....###", "..##...##..", ".#########.", ".##.###.##.", "....###...."];

type Test = { nick: string; what: "cursor" | "site" | "both" };
const STAFF = ["owner", "headadmin", "admin"];
const TEST_KEY = "trapmasters-look-test";
// The old style had no ornaments. What was on is remembered and comes back with another style.
const ORNAMENTS: Key[] = ["dripstones", "cobwebs", "torches", "lanterns", "vines", "lava", "embers", "fireflies", "snow", "petals"];
const BEFORE_CLASSIC = "trapmasters-before-classic";

// Styles drawn by artists are kept as "s:" and their number.
const ARTIST = /^s:([0-9a-f-]{36})$/;
type ArtistStyle = { id: string; name: string; h: number; s: number; by: string | null };

export default function SiteSettings() {
  const [extras, setExtras] = useState<Extra[]>([]);
  const [drawn, setDrawn] = useState<ArtistStyle[]>([]);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  // Shown in the sheet: the nick, or the e-mail for the staff.
  const [account, setAccount] = useState("");
  const [roles, setRoles] = useState<string[] | null>(null);
  const [mc, setMc] = useState("");
  const [looks, setLooks] = useState<Looks | null>(null);
  const [test, setTest] = useState<Test | null>(null);
  const [draft, setDraft] = useState<Test>({ nick: "", what: "both" });
  const [note, setNote] = useState("");
  const [cursors, setCursors] = useState<Record<string, string>>({});
  const run = useRef(0);
  const play = useClickSounds(prefs.sfx === "on", Number(prefs.volume) / 100, prefs.click);

  const owner = !!roles?.includes("owner");
  const creator = owner || !!roles?.includes("trapcreator");
  const staff = !!roles?.some((r) => STAFF.includes(r));

  // Styles and cursors are downloaded here, and only when something other than
  // the default is chosen.
  const paint = useCallback(async (next: Prefs, trial: Test | null, skin: string) => {
    const turn = ++run.current;
    const root = document.documentElement;
    ATTRIBUTES.forEach((key) => { root.dataset[key] = next[key]; });
    const siteTest = trial && trial.what !== "cursor";
    const cursorTest = trial && trial.what !== "site";
    try {
      let vars: Record<string, string> = {};
      const drawnId = next.theme.match(ARTIST)?.[1];
      const spec = drawnId && !siteTest ? await loadArtistStyle(drawnId) : null;
      if (turn !== run.current) return;
      let sheet = document.getElementById("tm-artist-style");
      if (spec && !sheet) { sheet = document.createElement("style"); sheet.id = "tm-artist-style"; document.head.append(sheet); }
      if (sheet) sheet.textContent = spec ? artistCss(spec) : "";
      setExtras(spec?.extras ?? []);
      if (spec) root.dataset.theme = "artist";
      // A style that no longer exists becomes the default one.
      if (!spec && !(drawnId && siteTest) && next.theme !== "red" && next.theme !== "skin" && !(await loadLooks()).THEMES[next.theme]) { next = { ...next, theme: "red" }; root.dataset.theme = "red"; localStorage.setItem(KEYS.theme, "red"); setPrefs((now) => ({ ...now, theme: "red" })); }
      if (siteTest || next.theme !== "red" || next.mode === "light") {
        const themes = await loadLooks();
        const wanted = siteTest ? trial.nick : next.theme === "skin" ? skin : "";
        const theme = spec ? styleTheme(spec) : wanted ? await themes.skinTheme(wanted) : themes.THEMES[next.theme] ?? themes.THEMES.red;
        vars = themes.themeVars(theme, next.mode);
      }
      if (turn !== run.current) return;
      ["50", "100", "200", "300", "400", "500", "600", "700", "800", "900", "950"].map((n) => `--c${n}`).concat("--background", "--glow", "--glow2", "--panel", "--pattern")
        .forEach((name) => (vars[name] ? root.style.setProperty(name, vars[name]) : root.style.removeProperty(name)));
      // The next page shows the same style at once, before any script runs.
      localStorage.setItem("trapmasters-vars", JSON.stringify(vars));
    } catch { if (siteTest) setNote("Nie udało się pobrać skina dla tego nicku."); }
    try {
      const wantsHead = cursorTest || next.cursor === "head";
      const nick = cursorTest ? trial.nick : skin;
      let image = "";
      let hot = "";
      if (wantsHead ? nick : next.cursor !== "none") {
        const themes = await loadLooks();
        image = wantsHead ? await themes.headCursor(nick) : themes.cursorImage(next.cursor);
        hot = wantsHead ? await themes.headCursor(nick, true) : themes.cursorImage(next.cursor, true);
      }
      if (turn !== run.current) return;
      if (image) { root.style.setProperty("--cursor", `url(${image}) 1 1`); root.style.setProperty("--cursor-hot", `url(${hot}) 1 1`); root.dataset.cursor = "on"; } else delete root.dataset.cursor;
    } catch { if (cursorTest) setNote("Nie udało się pobrać skina dla tego nicku."); }
  }, []);

  useEffect(() => {
    const saved = { ...DEFAULTS };
    (Object.keys(KEYS) as Key[]).forEach((key) => { saved[key] = localStorage.getItem(KEYS[key]) ?? DEFAULTS[key]; });
    const skin = localStorage.getItem("trapmasters-my-skin") ?? "";
    let trial: Test | null = null;
    try { trial = JSON.parse(sessionStorage.getItem(TEST_KEY) ?? "null") as Test | null; } catch { /* a broken entry means no test */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(saved);
    setMc(skin);
    setTest(trial);
    void paint(saved, trial, skin);

    const supabase = createClient();
    async function who(user: { id: string; email?: string } | undefined) {
      let mine: string[] = [];
      let nick = "";
      if (user) {
        const { data, error } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
        if (error) return;
        mine = (data ?? []).map((row: { role: string }) => row.role);
        if (mine.some((r) => r === "trapcreator" || r === "owner")) {
          const { data: card } = await supabase.from("creator_profiles").select("minecraft_username").eq("user_id", user.id).maybeSingle();
          nick = card?.minecraft_username ?? "";
        }
      }
      const { data: own } = user ? await supabase.from("profiles").select("nickname").eq("user_id", user.id).maybeSingle() : { data: null };
      const known = mine.some((r) => ["admin", "headadmin", "owner"].includes(r)) ? user?.email : "";
      setAccount(user ? [own?.nickname ?? "Gracz", known].filter(Boolean).join(" · ") : "");
      setRoles(mine);
      setMc(nick);
      if (nick) localStorage.setItem("trapmasters-my-skin", nick); else localStorage.removeItem("trapmasters-my-skin");
      // Creator-only looks go away together with the rank, and a test with the owner account.
      const allowed = mine.some((r) => r === "trapcreator" || r === "owner");
      const helps = mine.some((r) => STAFF.includes(r));
      if (!mine.includes("owner") && sessionStorage.getItem(TEST_KEY)) { sessionStorage.removeItem(TEST_KEY); setTest(null); trial = null; }
      setPrefs((now) => {
        const next = { ...now };
        if (!allowed && (next.theme.startsWith("tc_") || next.theme === "skin")) next.theme = "red";
        if (!allowed && (next.cursor.startsWith("tc_") || next.cursor === "head")) next.cursor = "none";
        if (!helps && next.theme.startsWith("ad_")) next.theme = "red";
        if (!helps && next.cursor.startsWith("ad_")) next.cursor = "none";
        if (next.theme !== now.theme) localStorage.setItem(KEYS.theme, next.theme);
        if (next.cursor !== now.cursor) localStorage.setItem(KEYS.cursor, next.cursor);
        if (next.theme !== now.theme || next.cursor !== now.cursor || nick !== skin) queueMicrotask(() => void paint(next, trial, nick));
        return next;
      });
    }
    void supabase.auth.getSession().then(({ data }) => who(data.session?.user));
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT" || event === "SIGNED_IN") queueMicrotask(() => void who(session?.user));
    });
    return () => listener.subscription.unsubscribe();
  }, [paint]);

  useEffect(() => {
    if (!open || looks) return;
    void loadLooks().then((themes) => {
      setLooks(themes);
      setCursors(Object.fromEntries(themes.CURSORS.map(([key]) => [key, themes.cursorImage(key)])));
    });
  }, [open, looks]);

  useEffect(() => {
    if (!open) return;
    const load = () => void createClient().rpc("tm_my_styles").then(({ data }) => setDrawn((data ?? []) as ArtistStyle[]));
    load();
    window.addEventListener("trapmasters-styles-change", load);
    return () => window.removeEventListener("trapmasters-styles-change", load);
  }, [open]);

  useEffect(() => {
    if (!open || !looks || !creator || !mc) return;
    void looks.headCursor(mc).then((image) => setCursors((all) => ({ ...all, head: image }))).catch(() => {});
  }, [open, looks, creator, mc]);

  function change(key: Key, value: string) {
    const next = { ...prefs, [key]: value };
    if (key === "theme" && value !== prefs.theme) {
      if (value === "classic") {
        localStorage.setItem(BEFORE_CLASSIC, ORNAMENTS.filter((name) => prefs[name] === "on").join());
        ORNAMENTS.forEach((name) => { next[name] = "off"; });
      } else if (prefs.theme === "classic") {
        const before = (localStorage.getItem(BEFORE_CLASSIC) ?? "").split(",");
        ORNAMENTS.forEach((name) => { if (before.includes(name)) next[name] = "on"; });
      }
      ORNAMENTS.forEach((name) => { if (next[name] !== prefs[name]) localStorage.setItem(KEYS[name], next[name]); });
    }
    setPrefs(next);
    localStorage.setItem(KEYS[key], value);
    void paint(next, test, mc);
    if (key === "click") play(value);
    // Other components listen for these.
    if (key === "language") window.dispatchEvent(new CustomEvent("trapmasters-language-change", { detail: value }));
    if (key === "sound") window.dispatchEvent(new CustomEvent("trapmasters-music-change", { detail: value === "true" }));
    if (key === "perf") window.dispatchEvent(new Event("trapmasters-perf-change"));
  }

  function reset() {
    if (!window.confirm("Przywrócić domyślne ustawienia?")) return;
    const next = { ...DEFAULTS, language: prefs.language };
    setPrefs(next);
    (Object.keys(KEYS) as Key[]).forEach((key) => { if (next[key] !== prefs[key]) localStorage.setItem(KEYS[key], next[key]); });
    void paint(next, test, mc);
    window.dispatchEvent(new CustomEvent("trapmasters-music-change", { detail: false }));
    window.dispatchEvent(new Event("trapmasters-perf-change"));
  }

  function startTest(event: FormEvent) {
    event.preventDefault();
    const nick = draft.nick.trim();
    if (!/^[A-Za-z0-9_]{3,16}$/.test(nick)) { setNote("Wpisz poprawny nick Minecraft (od 3 do 16 znaków)."); return; }
    setNote("");
    const next = { ...draft, nick };
    setTest(next);
    sessionStorage.setItem(TEST_KEY, JSON.stringify(next));
    void paint(prefs, next, mc);
  }

  function stopTest() {
    setTest(null);
    setNote("");
    sessionStorage.removeItem(TEST_KEY);
    void paint(prefs, null, mc);
  }

  const themeButton = ([key, theme]: [string, Looks["THEMES"][string]]) => {
    const color = Array.isArray(theme.base) ? theme.base[5] : `hsl(${theme.base.h} ${theme.base.s}% 52%)`;
    const second = theme.second === undefined ? "#0a0506" : `hsl(${theme.second} 70% 40%)`;
    // Styles of a rank are shown as big moving banners.
    if (theme.creator || theme.staff) return (
      <button key={key} type="button" className="tm-banner" data-banner={key} aria-pressed={prefs.theme === key} onClick={() => change("theme", key)} style={{ "--a": color, "--b": second } as React.CSSProperties}>
        <span className="block text-base">{theme.name}</span><span className="block text-[10px] opacity-80">{theme.creator ? "Tylko dla Trap Creators" : "Tylko dla administracji"}</span>
      </button>
    );
    return (
      <button key={key} type="button" className="tm-chip flex items-center gap-2" aria-pressed={prefs.theme === key} onClick={() => change("theme", key)}>
        <span className="h-4 w-4 shrink-0 rounded-sm" style={{ background: `linear-gradient(135deg, ${color} 55%, ${second} 55%)` }} /><span>{theme.name}</span>
      </button>
    );
  };

  const cursorCard = (key: string, name: string, forWhom: React.ReactNode, disabled = false) => (
    <button key={key} type="button" disabled={disabled} aria-pressed={prefs.cursor === key} onClick={() => change("cursor", key)} className="tm-chip !flex !items-center !gap-3 !rounded-xl text-left disabled:opacity-50">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {cursors[key] ? <img src={cursors[key]} alt="" className="h-9 w-9 [image-rendering:pixelated]" /> : <span className="grid h-9 w-9 place-items-center">↖</span>}
      <span><span className="block">{name}</span><span className="block text-[11px] text-white/60">{forWhom}</span></span>
    </button>
  );

  const all = looks ? Object.entries(looks.THEMES) : [];
  const tabs = owner ? [...TABS.map(([name]) => name), "Test (Owner)", "Start strony"] : TABS.map(([name]) => name);

  return (<>
    {extras.map((item, i) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img key={i} src={item.img} alt="" className="tm-extra" data-move={item.move} style={{ left: `${item.x}%`, top: `${item.y}%`, width: `min(${item.size}px, 24vw)` }} />
    ))}
    <div className="tm-corner fixed bottom-5 right-5 z-[100]">
      {open && (
        <div className="tm-panel tm-sheet mb-3 max-h-[75vh] w-[26rem] max-w-[90vw] overflow-y-auto p-5 text-white">
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-bold">Ustawienia</h2><button type="button" className="tm-ghost text-sm" onClick={() => setOpen(false)}>Zamknij</button></div>
          <div className="mb-4 flex flex-wrap gap-2 border-b border-white/10 pb-3">
            {tabs.map((name, i) => <button key={name} type="button" className="tm-chip" aria-pressed={tab === i} onClick={() => setTab(i)}>{name}</button>)}
          </div>
          {TABS[tab]?.[1].filter(([key]) => !NEEDS[key] || prefs[NEEDS[key]!] === "on").map(([key, label, options]) => options === SHOW || options === SWITCH || key === "sound" || key === "perf" ? (
            <button key={key} type="button" role="switch" className="tm-set" aria-checked={prefs[key] === (key === "sound" ? "true" : key === "perf" ? "low" : "on")} onClick={() => { const [on, off] = key === "sound" ? ["true", "false"] : key === "perf" ? ["low", "normal"] : ["on", "off"]; change(key, prefs[key] === on ? off : on); }}>
              <span>{label}{key === "perf" && <span className="block text-xs text-white/60">Najprostszy, bez lagów</span>}</span><span className="tm-switch" aria-hidden="true" />
            </button>
          ) : key === "language" ? (
            <label key={key} className="mb-4 block"><span className="mb-2 block">{label}</span><select className="tm-input" value={prefs.language} onChange={(e) => change("language", e.target.value)}>{options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
          ) : (
            <div key={key} className="mb-4" data-quiet={key === "click" || undefined}>
              <p className="mb-2">{label}</p>
              <div className="flex flex-wrap gap-2">
                {options.map(([value, text]) => (
                  <button key={value} type="button" className="tm-chip" aria-pressed={prefs[key] === value} onClick={() => change(key, value)}>{text}</button>
                ))}
              </div>
            </div>
          ))}
          {tab === 0 && <>
            {!looks && <p className="text-sm text-white/60">Ładowanie...</p>}
            <p className="mb-2 text-sm text-white/60">Styl strony</p>
            <div className="mb-4 flex flex-wrap gap-2">{all.filter(([, t]) => !t.creator && !t.staff).map(themeButton)}</div>
            {!!drawn.length && <>
              <p className="mb-2 text-sm text-white/60">Style Artystów</p>
              <div className="mb-4 flex flex-wrap gap-2">{drawn.map((style) => (
                <button key={style.id} type="button" className="tm-chip flex items-center gap-2" aria-pressed={prefs.theme === `s:${style.id}`} onClick={() => change("theme", `s:${style.id}`)}>
                  <span className="h-4 w-4 shrink-0 rounded-sm" style={{ background: `hsl(${Number(style.h) || 0} ${Number(style.s) || 0}% 50%)` }} /><span data-noedit>{style.name}{style.by ? ` · ${style.by}` : ""}</span>
                </button>))}</div>
            </>}
            {/* Nobody hears about looks they cannot have. */}
            {creator && <>
              <p className="mb-2 text-sm text-white/60">Style Trap Creators</p>
              <div className="mb-4 grid grid-cols-2 gap-2">
                {all.filter(([, t]) => t.creator).map(themeButton)}
                <button type="button" className="tm-chip flex items-center gap-2" disabled={!mc} aria-pressed={prefs.theme === "skin"} onClick={() => change("theme", "skin")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {mc && <img src={`https://mc-heads.net/avatar/${mc}/24`} alt="" className="h-6 w-6 [image-rendering:pixelated]" />}
                  <span className="text-left"><span className="block">Kolory mojego skina</span><span className="block text-[10px] opacity-70">Tylko dla Trap Creators</span></span>
                </button>
                {!mc && <p className="text-xs text-white/60">Ustaw nick Minecraft na swojej karcie w zakładce Trap Creators.</p>}
              </div>
            </>}
            {staff && <>
              <p className="mb-2 text-sm text-white/60">Style administracji</p>
              <div className="mb-4 grid gap-2">{all.filter(([, t]) => t.staff).map(themeButton)}</div>
            </>}
          </>}
          {tab === 3 && (
            <div className="mb-4 grid gap-2">
              <p className="text-sm text-white/60">Kursor działa tylko na tej stronie.</p>
              {cursorCard("none", "Zwykły kursor", "Dla każdego")}
              {looks?.CURSORS.filter(([, , rank]) => !rank || (rank === "creator" ? creator : staff)).map(([key, name, rank]) => cursorCard(key, name, rank === "creator" ? "Tylko dla Trap Creators" : rank ? "Tylko dla administracji" : "Dla każdego"))}
              {creator && cursorCard("head", "Główka mojego skina", mc ? <><span>Tylko dla:</span> <span data-noedit>{mc}</span></> : "Ustaw nick Minecraft na swojej karcie w zakładce Trap Creators.", !mc)}
            </div>
          )}
          {tab === 4 && (
            <label className="mb-4 block text-sm text-white/60">Głośność
              <input type="range" min="0" max="100" value={prefs.volume} onChange={(e) => change("volume", e.target.value)} className="mt-2 w-full accent-red-500" />
            </label>
          )}
          {tab === 5 && owner && (
            <form onSubmit={startTest} className="mb-4 grid gap-3">
              <p className="text-sm text-white/60">Zobacz stronę tak, jak wyglądałaby z kursorem i kolorami skina danego gracza. Widzisz to tylko Ty.</p>
              <input className="tm-input" placeholder="Nick Minecraft" maxLength={16} value={draft.nick} onChange={(e) => setDraft({ ...draft, nick: e.target.value })} />
              <div className="flex flex-wrap gap-2">
                {([["cursor", "Kursor"], ["site", "Cała strona"], ["both", "Oba"]] as const).map(([key, label]) => <button key={key} type="button" className="tm-chip" aria-pressed={draft.what === key} onClick={() => setDraft({ ...draft, what: key })}>{label}</button>)}
              </div>
              <div className="flex gap-2"><button className="tm-btn">Włącz test</button>{test && <button type="button" className="tm-ghost" onClick={stopTest}>Wyłącz test</button>}</div>
              {note && <p role="alert" className="text-sm">{note}</p>}
            </form>
          )}
          {tab === 6 && owner && <LaunchControl />}
          {tab < 5 && <button type="button" className="mb-3 text-sm underline" onClick={reset}>Przywróć domyślne ustawienia</button>}
          <div className="border-t border-white/10 pt-3 text-sm">
            {account && <p data-noedit className="mb-2 break-all text-white/60">{account}</p>}
            <a href={account ? "/account" : "/login"} className="tm-btn block text-center">{account ? "Personalizuj konto" : "Zaloguj się"}</a>
          </div>
        </div>
      )}
      <div className="flex items-end justify-end gap-2">
        {test && <button type="button" className="tm-chip" onClick={stopTest}><span>Wyłącz test</span> <span data-noedit>({test.nick})</span></button>}
        <LampLever lit={prefs.mode === "light"} onFlip={() => change("mode", prefs.mode === "light" ? "dark" : "light")} />
        <button type="button" onClick={() => setOpen(!open)} aria-label="Ustawienia" aria-expanded={open} className="tm-btn grid h-14 w-14 place-items-center !rounded-xl !p-0">
          <svg viewBox="0 0 11 11" className="tm-pixel h-7 w-7" aria-hidden="true">
            {GEAR.flatMap((row, y) => [...row].map((cell, x) => cell === "#" && <rect key={`${x}-${y}`} x={x} y={y} width="1.03" height="1.03" fill="#fff" />))}
          </svg>
        </button>
      </div>
    </div>
  </>);
}
