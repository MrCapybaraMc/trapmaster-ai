"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "../lib/supabase/client";
import { LANGUAGES } from "../lib/translations";

const KEYS = {
  language: "trapmasters-language", theme: "trapmasters-theme", accent: "trapmasters-accent", font: "trapmasters-font",
  text: "trapmasters-text", panels: "trapmasters-panels", corners: "trapmasters-corners", motion: "trapmasters-motion",
  dripstones: "trapmasters-effects", cobwebs: "trapmasters-cobwebs", torches: "trapmasters-torches", lava: "trapmasters-lava", embers: "trapmasters-embers",
  sound: "trapmasters_music_enabled", sfx: "trapmasters-sfx", volume: "trapmasters-volume",
} as const;
type Key = keyof typeof KEYS;
type Prefs = Record<Key, string>;

const DEFAULTS: Prefs = {
  language: "pl", theme: "red", accent: "red", font: "pixel", text: "normal", panels: "solid", corners: "round", motion: "on",
  dripstones: "on", cobwebs: "off", torches: "off", lava: "on", embers: "on", sound: "false", sfx: "on", volume: "60",
};

type Option = [string, string];
const SHOW: Option[] = [["on", "Pokaż"], ["off", "Ukryj"]];
const SWITCH: Option[] = [["on", "Włączone"], ["off", "Wyłączone"]];
const TABS: [string, [Key, string, Option[]][]][] = [
  ["Wygląd", [
    ["theme", "Motyw kolorów", [["red", "Czarno-czerwony"], ["green", "Czarno-zielony"], ["purple", "Czarno-fioletowy"], ["blue", "Czarno-niebieski"], ["gold", "Czarno-złoty"], ["pink", "Czarno-różowy"], ["mono", "Czarno-biały"]]],
    ["accent", "Kolor nagłówków", [["red", "Jak motyw"], ["bone", "Kość"], ["gold", "Złoty"], ["white", "Biały"]]],
    ["panels", "Styl okienek", [["solid", "Pełne"], ["glass", "Szkło"], ["stone", "Kamień"]]],
    ["corners", "Rogi", [["round", "Zaokrąglone"], ["square", "Kwadratowe"]]],
    ["font", "Czcionka", [["pixel", "Pikselowa"], ["retro", "Retro 8-bit"], ["terminal", "Terminal"], ["round", "Zaokrąglona"], ["gothic", "Gotycka"], ["code", "Kod"], ["plain", "Zwykła"]]],
    ["text", "Rozmiar tekstu", [["normal", "Normalny"], ["large", "Duży"]]],
  ]],
  ["Ozdoby", [
    ["dripstones", "Dripstone w rogach", SHOW],
    ["cobwebs", "Pajęczyny", SHOW],
    ["torches", "Pochodnie", SHOW],
    ["lava", "Kapiąca lawa", SHOW],
    ["embers", "Iskry", SHOW],
    ["motion", "Animacje", SWITCH],
  ]],
  ["Dźwięk i język", [
    ["language", "Język / Language", LANGUAGES.map(([v, t]) => [v, t] as Option)],
    ["sfx", "Dźwięki kliknięć", SWITCH],
    ["sound", "Muzyka", [["true", "Włączona"], ["false", "Wyłączona"]]],
  ]],
];

function apply(prefs: Prefs) {
  const root = document.documentElement;
  (["theme", "accent", "font", "text", "panels", "corners", "motion", "dripstones", "cobwebs", "torches", "lava", "embers"] as Key[])
    .forEach((key) => { root.dataset[key] = prefs[key]; });
}

// A short square-wave "block" click, generated on the spot so nothing is downloaded.
function useClickSounds(enabled: boolean, volume: number) {
  const audio = useRef<AudioContext | null>(null);
  useEffect(() => {
    document.querySelectorAll<HTMLMediaElement>("audio,video").forEach((m) => { m.volume = volume; });
    const onPlay = (event: Event) => { (event.target as HTMLMediaElement).volume = volume; };
    const onClick = (event: MouseEvent) => {
      if (!enabled || !volume || !(event.target as Element).closest("button,a,summary,[role=button]")) return;
      const context = (audio.current ??= new AudioContext());
      void context.resume();
      const now = context.currentTime;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "square";
      oscillator.frequency.setValueAtTime(520, now);
      oscillator.frequency.exponentialRampToValueAtTime(180, now + 0.07);
      gain.gain.setValueAtTime(0.08 * volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(now);
      oscillator.stop(now + 0.1);
    };
    document.addEventListener("play", onPlay, true);
    document.addEventListener("click", onClick, true);
    return () => { document.removeEventListener("play", onPlay, true); document.removeEventListener("click", onClick, true); };
  }, [enabled, volume]);
}

const GEAR = ["....###....", ".##.###.##.", ".#########.", "..##...##..", "###.....###", "###.....###", "###.....###", "..##...##..", ".#########.", ".##.###.##.", "....###...."];

export default function SiteSettings() {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(0);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [email, setEmail] = useState("");
  useClickSounds(prefs.sfx === "on", Number(prefs.volume) / 100);

  useEffect(() => {
    const saved = { ...DEFAULTS };
    (Object.keys(KEYS) as Key[]).forEach((key) => { saved[key] = localStorage.getItem(KEYS[key]) ?? DEFAULTS[key]; });
    apply(saved);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(saved);

    const supabase = createClient();
    void supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? ""));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setEmail(session?.user.email ?? ""));
    return () => listener.subscription.unsubscribe();
  }, []);

  function change(key: Key, value: string) {
    const next = { ...prefs, [key]: value };
    setPrefs(next);
    localStorage.setItem(KEYS[key], value);
    apply(next);
    // Other components listen for these two.
    if (key === "language") window.dispatchEvent(new CustomEvent("trapmasters-language-change", { detail: value }));
    if (key === "sound") window.dispatchEvent(new CustomEvent("trapmasters-music-change", { detail: value === "true" }));
  }

  return (
    <div className="fixed bottom-5 right-5 z-[100]">
      {open && (
        <div className="tm-panel mb-3 max-h-[75vh] w-96 max-w-[90vw] overflow-y-auto p-5 text-white">
          <h2 className="mb-3 text-lg font-bold">Ustawienia</h2>
          <div className="mb-4 flex flex-wrap gap-2 border-b border-white/10 pb-3">
            {TABS.map(([name], i) => <button key={name} type="button" className="tm-chip" aria-pressed={tab === i} onClick={() => setTab(i)}>{name}</button>)}
          </div>
          {TABS[tab][1].map(([key, label, options]) => (
            <div key={key} className="mb-4">
              <p className="mb-2 text-sm text-white/60">{label}</p>
              <div className="flex flex-wrap gap-2">
                {options.map(([value, text]) => (
                  <button key={value} type="button" className="tm-chip" aria-pressed={prefs[key] === value} onClick={() => change(key, value)}>{text}</button>
                ))}
              </div>
            </div>
          ))}
          {tab === 2 && (
            <label className="mb-4 block text-sm text-white/60">Głośność
              <input type="range" min="0" max="100" value={prefs.volume} onChange={(e) => change("volume", e.target.value)} className="mt-2 w-full accent-red-500" />
            </label>
          )}
          <div className="border-t border-white/10 pt-3 text-sm">
            {email && <p data-noedit className="mb-2 break-all text-white/60">{email}</p>}
            <a href={email ? "/account" : "/login"} className="tm-btn block text-center">{email ? "Personalizuj konto" : "Zaloguj się"}</a>
          </div>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-label="Ustawienia" aria-expanded={open} className="tm-btn ml-auto grid h-14 w-14 place-items-center !rounded-xl !p-0">
        <svg viewBox="0 0 11 11" className="tm-pixel h-7 w-7" aria-hidden="true">
          {GEAR.flatMap((row, y) => [...row].map((cell, x) => cell === "#" && <rect key={`${x}-${y}`} x={x} y={y} width="1.03" height="1.03" fill="#fff" />))}
        </svg>
      </button>
    </div>
  );
}
