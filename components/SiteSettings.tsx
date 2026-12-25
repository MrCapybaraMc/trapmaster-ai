"use client";

import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";
import { LANGUAGES } from "../lib/translations";

type Prefs = { language: string; sound: string; font: string; text: string; effects: string; accent: string };
const KEYS: Record<keyof Prefs, string> = {
  language: "trapmasters-language",
  sound: "trapmasters_music_enabled",
  font: "trapmasters-font",
  text: "trapmasters-text",
  effects: "trapmasters-effects",
  accent: "trapmasters-accent",
};
const DEFAULTS: Prefs = { language: "pl", sound: "false", font: "pixel", text: "normal", effects: "on", accent: "red" };

const GROUPS: [keyof Prefs, string, [string, string][]][] = [
  ["language", "Język / Language", LANGUAGES.map(([value, text]) => [value, text])],
  ["sound", "Muzyka", [["true", "Włączona"], ["false", "Wyłączona"]]],
  ["accent", "Kolor nagłówków", [["red", "Czerwony"], ["crimson", "Karmazyn"], ["ember", "Lawa"], ["bone", "Kość"]]],
  ["font", "Czcionka", [["pixel", "Pikselowa"], ["retro", "Retro 8-bit"], ["terminal", "Terminal"], ["round", "Zaokrąglona"], ["gothic", "Gotycka"], ["code", "Kod"], ["plain", "Zwykła"]]],
  ["text", "Rozmiar tekstu", [["normal", "Normalny"], ["large", "Duży"]]],
  ["effects", "Dripstone w rogach", [["on", "Pokaż"], ["off", "Ukryj"]]],
];

function apply(prefs: Prefs) {
  const root = document.documentElement;
  root.dataset.accent = prefs.accent;
  root.dataset.font = prefs.font;
  root.dataset.text = prefs.text;
  root.dataset.effects = prefs.effects;
}

export default function SiteSettings() {
  const [open, setOpen] = useState(false);
  const [prefs, setPrefs] = useState<Prefs>(DEFAULTS);
  const [email, setEmail] = useState("");

  useEffect(() => {
    const saved = { ...DEFAULTS };
    (Object.keys(KEYS) as (keyof Prefs)[]).forEach((key) => {
      saved[key] = localStorage.getItem(KEYS[key]) ?? DEFAULTS[key];
    });
    apply(saved);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPrefs(saved);

    const supabase = createClient();
    void supabase.auth.getSession().then(({ data }) => setEmail(data.session?.user.email ?? ""));
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => setEmail(session?.user.email ?? ""));
    return () => listener.subscription.unsubscribe();
  }, []);

  function change(key: keyof Prefs, value: string) {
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
        <div className="tm-panel mb-3 max-h-[75vh] w-80 max-w-[90vw] overflow-y-auto p-5 text-white">
          <h2 className="mb-4 text-lg font-bold">Ustawienia</h2>
          {GROUPS.map(([key, label, options]) => (
            <div key={key} className="mb-4">
              <p className="mb-2 text-sm text-white/60">{label}</p>
              <div className="flex flex-wrap gap-2">
                {options.map(([value, text]) => (
                  <button key={value} type="button" className="tm-chip" aria-pressed={prefs[key] === value} onClick={() => change(key, value)}>
                    {text}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <div className="border-t border-white/10 pt-3 text-sm">
            {email && <p className="mb-2 break-all text-white/60">{email}</p>}
            <a href={email ? "/account" : "/login"} className="tm-btn block text-center">
              {email ? "Personalizuj konto" : "Zaloguj się"}
            </a>
          </div>
        </div>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-label="Ustawienia" className="tm-btn h-14 w-14 rounded-full text-2xl">
        ⚙️
      </button>
    </div>
  );
}
