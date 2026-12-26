"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../lib/supabase/client";
import { LANGUAGES } from "../lib/translations";

type Looks = typeof import("../lib/themes");
const loadLooks = () => import("../lib/themes");

const KEYS = {
  language: "trapmasters-language", theme: "trapmasters-theme", mode: "trapmasters-mode", accent: "trapmasters-accent", font: "trapmasters-font",
  text: "trapmasters-text", panels: "trapmasters-panels", corners: "trapmasters-corners", motion: "trapmasters-motion", perf: "trapmasters-perf", cursor: "trapmasters-cursor",
  dripstones: "trapmasters-effects", dripkind: "trapmasters-dripkind", drip: "trapmasters-drip", cobwebs: "trapmasters-cobwebs", torches: "trapmasters-torches", lava: "trapmasters-lava", embers: "trapmasters-embers",
  sound: "trapmasters_music_enabled", sfx: "trapmasters-sfx", volume: "trapmasters-volume",
} as const;
type Key = keyof typeof KEYS;
type Prefs = Record<Key, string>;

const DEFAULTS: Prefs = {
  language: "en", theme: "red", mode: "dark", accent: "red", font: "pixel", text: "normal", panels: "solid", corners: "round", motion: "on", perf: "normal", cursor: "none",
  dripstones: "on", dripkind: "stone", drip: "corners", cobwebs: "off", torches: "off", lava: "on", embers: "on", sound: "false", sfx: "on", volume: "60",
};
const ATTRIBUTES: Key[] = ["theme", "mode", "accent", "font", "text", "panels", "corners", "motion", "perf", "dripstones", "dripkind", "drip", "cobwebs", "torches", "lava", "embers"];

type Option = [string, string];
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
  ]],
  ["Ozdoby", [
    ["dripstones", "Dripstone", SHOW],
    ["dripkind", "Rodzaj dripstone", [["stone", "Zwykły"], ["ice", "Sople lodu"], ["amethyst", "Ametyst"], ["magma", "Magma"], ["sculk", "Sculk"], ["copper", "Miedź"], ["quartz", "Kwarc"]]],
    ["drip", "Układ dripstone", [["corners", "Rogi"], ["ceiling", "Cały sufit"], ["pillars", "Filary"]]],
    ["cobwebs", "Pajęczyny", SHOW],
    ["torches", "Pochodnie", SHOW],
    ["lava", "Kapiąca lawa", SHOW],
    ["embers", "Iskry", SHOW],
  ]],
  ["Kursor", []],
  ["Dźwięk i język", [
    ["language", "Język / Language", LANGUAGES.map(([v, t]) => [v, t] as Option)],
    ["sfx", "Dźwięki kliknięć", SWITCH],
    ["sound", "Muzyka", [["true", "Włączona"], ["false", "Wyłączona"]]],
  ]],
];

// A short square-wave "block" click, generated on the spot so nothing is downloaded.
function useClickSounds(enabled: boolean, volume: number) {
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((m) => { m.volume = volume; });
    const onPlay = (event: Event) => { (event.target as HTMLMediaElement).volume = volume; };
    const onClick = (event: MouseEvent) => {
      const target = (event.target as Element).closest("button,a,summary,[role=button]");
      if (!enabled || !volume || !target) return;
      const context = (audio.current ??= new AudioContext());
      void context.resume();
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      // The lever clunks lower than ordinary buttons.
      const [from, to, length] = target.classList.contains("tm-lamp") ? [210, 70, 0.13] : [520, 180, 0.07];
      oscillator.type = "square";
      oscillator.frequency.setValueAtTime(from, now);
      oscillator.frequency.exponentialRampToValueAtTime(to, now + length);
      gain.gain.setValueAtTime(0.08 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + length + 0.02);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + length + 0.03);
    };
    document.addEventListener("play", onPlay, true);
    document.addEventListener("click", onClick, true);
    return () => { document.removeEventListener("play", onPlay, true); document.removeEventListener("click", onClick, true); };
  }, [enabled, volume]);
}

const GEAR = ["....###....", ".##.###.##.", ".#########.", "..##...##..", "###.....###", "###.....###", "###.....###", "..##...##..", ".#########.", ".##.###.##.", "....###...."];
const LAMP = ["kkkkkkkkkkkk", "kaabkaabkaak", "kabbkabbkabk", "kbbckbbckbbk", "kkkkkkkkkkkk", "kabkaaabkaak", "kbbkabbbkabk", "kbckbbbckbbk", "kkkkkkkkkkkk", "kaabkaabkaak", "kbbckbbckbbk", "kkkkkkkkkkkk"];

// A redstone lamp with a lever on it: lit = light mode, off = dark mode.
function Lamp({ lit, onFlip }: { lit: boolean; onFlip: () => void }) {
  const ink = lit ? { k: "#7a4a1c", a: "#fff6c9", b: "#ffd873", c: "#f3a83c" } : { k: "#24140c", a: "#6d4526", b: "#54331b", c: "#3f2513" };
  return (
    <button type="button" className="tm-lamp" data-lit={lit} aria-pressed={lit} aria-label={lit ? "Wyłącz lampę: tryb ciemny" : "Zapal lampę: tryb jasny"} title={lit ? "Tryb jasny" : "Tryb ciemny"} onClick={onFlip}>
      <svg viewBox="0 0 12 12" className="tm-pixel" aria-hidden="true">
        {LAMP.flatMap((row, y) => [...row].map((cell, x) => <rect key={`${x}-${y}`} x={x} y={y} width="1.04" height="1.04" fill={ink[cell as keyof typeof ink]} />))}
        <g className="tm-lever"><rect x="5.4" y="1.6" width="1.2" height="5.4" fill="#8a6237" /><rect x="5.4" y="1.6" width=".5" height="5.4" fill="#b98a55" /><rect x="5.4" y="1.2" width="1.2" height="1" fill={lit ? "#ff3b26" : "#5b0f08"} /></g>
        <rect x="3.5" y="6.4" width="5" height="3" fill="#6f6f6f" /><rect x="3.5" y="6.4" width="5" height=".8" fill="#9a9a9a" /><rect x="3.5" y="8.7" width="5" height=".7" fill="#474747" />
      </svg>
    </button>
  );
}

type Test = { nick: string; what: "cursor" | "site" | "both" };
const TEST_KEY = "trapmasters-look-test";

export default function SiteSettings() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [email, setEmail] = useState("");
  const [roles, setRoles] = useState<string[] | null>(null);
  const [mc, setMc] = useState("");
  const [looks, setLooks] = useState<Looks | null>(null);
  const [test, setTest] = useState<Test | null>(null);
  const [draft, setDraft] = useState<Test>({ nick: "", what: "both" });
  const [note, setNote] = useState("");
  const [cursors, setCursors] = useState<Record<string, string>>({});
  const run = useRef(0);
  useClickSounds(prefs.sfx === "on", Number(prefs.volume) / 100);

  const owner = !!roles?.includes("owner");
  const creator = owner || !!roles?.includes("trapcreator");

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
      if (siteTest || next.theme !== "red" || next.mode === "light") {
        const themes = await loadLooks();
        const wanted = siteTest ? trial.nick : next.theme === "skin" ? skin : "";
        const theme = wanted ? await themes.skinTheme(wanted) : themes.THEMES[next.theme] ?? themes.THEMES.red;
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
      if (wantsHead ? nick : next.cursor !== "none") {
        const themes = await loadLooks();
        image = wantsHead ? await themes.headCursor(nick) : themes.cursorImage(next.cursor);
      }
      if (turn !== run.current) return;
      if (image) { root.style.setProperty("--cursor", `url(${image}) 1 1`); root.dataset.cursor = "on"; } else delete root.dataset.cursor;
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
      setEmail(user?.email ?? "");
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
      setRoles(mine);
      setMc(nick);
      if (nick) localStorage.setItem("trapmasters-my-skin", nick); else localStorage.removeItem("trapmasters-my-skin");
      // Creator-only looks go away together with the rank, and a test with the owner account.
      const allowed = mine.some((r) => r === "trapcreator" || r === "owner");
      if (!mine.includes("owner") && sessionStorage.getItem(TEST_KEY)) { sessionStorage.removeItem(TEST_KEY); setTest(null); trial = null; }
      setPrefs((now) => {
        const next = { ...now };
        if (!allowed && (next.theme.startsWith("tc_") || next.theme === "skin")) next.theme = "red";
        if (!allowed && (next.cursor.startsWith("tc_") || next.cursor === "head")) next.cursor = "none";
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
    if (!open || !looks || !creator || !mc) return;
    void looks.headCursor(mc).then((image) => setCursors((all) => ({ ...all, head: image }))).catch(() => {});
  }, [open, looks, creator, mc]);

  function change(key: Key, value: string) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    localStorage.setItem(KEYS[key], value);
    void paint(next, test, mc);
    // Other components listen for these.
    if (key === "language") window.dispatchEvent(new CustomEvent("trapmasters-language-change", { detail: value }));
    if (key === "sound") window.dispatchEvent(new CustomEvent("trapmasters-music-change", { detail: value === "true" }));
    if (key === "perf") window.dispatchEvent(new Event("trapmasters-perf-change"));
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
  const tabs = owner ? [...TABS.map(([name]) => name), "Test (Owner)"] : TABS.map(([name]) => name);

  return (
    <div className="fixed bottom-5 right-5 z-[100]">
      {open && (
        <div className="tm-panel mb-3 max-h-[75vh] w-[26rem] max-w-[90vw] overflow-y-auto p-5 text-white">
          <h2 className="mb-3 text-lg font-bold">Ustawienia</h2>
          <div className="mb-4 flex flex-wrap gap-2 border-b border-white/10 pb-3">
            {tabs.map((name, i) => <button key={name} type="button" className="tm-chip" aria-pressed={tab === i} onClick={() => setTab(i)}>{name}</button>)}
          </div>
          {TABS[tab]?.[1].map(([key, label, options]) => (
            <div key={key} className="mb-4">
              <p className="mb-2 text-sm text-white/60">{label}</p>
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
            <div className="mb-4 flex flex-wrap gap-2">{all.filter(([, t]) => !t.creator).map(themeButton)}</div>
            <p className="mb-2 text-sm text-white/60">Tylko dla Trap Creators</p>
            {creator ? (
              <div className="mb-4 flex flex-wrap gap-2">
                {all.filter(([, t]) => t.creator).map(themeButton)}
                <button type="button" className="tm-chip" disabled={!mc} aria-pressed={prefs.theme === "skin"} onClick={() => change("theme", "skin")}>Kolory mojego skina</button>
                {!mc && <p className="text-xs text-white/60">Ustaw nick Minecraft na swojej karcie w zakładce Trap Creators.</p>}
              </div>
            ) : <p className="mb-4 text-xs text-white/60">6 stylów i styl z kolorów skina czekają na Trap Creators.</p>}
          </>}
          {tab === 3 && (
            <div className="mb-4 grid gap-2">
              <p className="text-sm text-white/60">Kursor działa tylko na tej stronie.</p>
              {cursorCard("none", "Zwykły kursor", "Dla każdego")}
              {looks?.CURSORS.filter(([, , only]) => !only).map(([key, name]) => cursorCard(key, name, "Dla każdego"))}
              {looks?.CURSORS.filter(([, , only]) => only).map(([key, name]) => cursorCard(key, name, "Tylko dla Trap Creators", !creator))}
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
          <div className="border-t border-white/10 pt-3 text-sm">
            {email && <p data-noedit className="mb-2 break-all text-white/60">{email}</p>}
            <a href={email ? "/account" : "/login"} className="tm-btn block text-center">{email ? "Personalizuj konto" : "Zaloguj się"}</a>
          </div>
        </div>
      )}
      <div className="flex items-end justify-end gap-2">
        {test && <button type="button" className="tm-chip" onClick={stopTest}><span>Wyłącz test</span> <span data-noedit>({test.nick})</span></button>}
        <Lamp lit={prefs.mode === "light"} onFlip={() => change("mode", prefs.mode === "light" ? "dark" : "light")} />
        <button type="button" onClick={() => setOpen(!open)} aria-label="Ustawienia" aria-expanded={open} className="tm-btn grid h-14 w-14 place-items-center !rounded-xl !p-0">
          <svg viewBox="0 0 11 11" className="tm-pixel h-7 w-7" aria-hidden="true">
            {GEAR.flatMap((row, y) => [...row].map((cell, x) => cell === "#" && <rect key={`${x}-${y}`} x={x} y={y} width="1.03" height="1.03" fill="#fff" />))}
          </svg>
        </button>
      </div>
    </div>
  );
}
