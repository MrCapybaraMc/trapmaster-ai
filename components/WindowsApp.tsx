"use client";

import { useEffect, useState } from "react";

// The Windows app: built from desktop/TrapMasters.cs, served as a plain file.
// Every other system installs the site itself from the browser: no file to
// download, so there is nothing an antivirus could stop.
export const APP_FILE = "/app/TrapMasters-Setup.exe";

const EXTRAS = [
  ["📁", "Schematy trafiają same do folderu Litematiki"],
  ["📌", "Okno nad Minecraftem, także przezroczyste"],
  ["⌨️", "Ctrl + Alt + T chowa i pokazuje aplikację w trakcie gry"],
  ["🗔", "Mały tryb w rogu ekranu"],
];
type System = "windows" | "linux" | "mac" | "android" | "iphone";
const SYSTEMS: [System, string, string[]][] = [
  ["windows", "Windows", ["Otwórz tę stronę w Edge albo Chrome.", "Kliknij ikonę instalacji po prawej stronie paska adresu.", "Potwierdź przyciskiem Zainstaluj."]],
  ["linux", "Linux", ["Otwórz tę stronę w Chrome, Chromium, Brave albo Edge.", "Kliknij ikonę instalacji po prawej stronie paska adresu.", "Aplikacja pojawi się na liście programów."]],
  ["mac", "macOS", ["W Safari wybierz z menu Plik, a potem Dodaj do Docka.", "W Chrome kliknij ikonę instalacji po prawej stronie paska adresu.", "Aplikacja pojawi się na liście programów."]],
  ["android", "Android", ["Otwórz tę stronę w Chrome.", "Otwórz menu z trzema kropkami.", "Wybierz Dodaj do ekranu głównego, a potem Zainstaluj."]],
  ["iphone", "iPhone / iPad", ["Otwórz tę stronę w Safari.", "Dotknij przycisku Udostępnij.", "Wybierz Do ekranu początkowego."]],
];
type Prompt = Event & { prompt: () => Promise<unknown> };

function WindowsMark() {
  return <svg viewBox="0 0 9 9" className="tm-pixel h-5 w-5 shrink-0" aria-hidden="true" fill="currentColor"><path d="M0 0h4v4H0zM5 0h4v4H5zM0 5h4v4H0zM5 5h4v4H5z" /></svg>;
}

export function WindowsButton({ className = "" }: { className?: string }) {
  return <a href={APP_FILE} download className={`tm-btn tm-windows inline-flex items-center justify-center gap-3 px-8 py-4 ${className}`}><WindowsMark /><span>Pobierz na Windows</span></a>;
}

export default function WindowsApp() {
  const [system, setSystem] = useState<System>("windows");
  const [prompt, setPrompt] = useState<Prompt | null>(null);

  useEffect(() => {
    const agent = navigator.userAgent;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSystem(/iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && navigator.maxTouchPoints > 1) ? "iphone" : /Android/.test(agent) ? "android" : /Macintosh/.test(agent) ? "mac" : /Linux|X11|CrOS/.test(agent) ? "linux" : "windows");
    const onPrompt = (event: Event) => { event.preventDefault(); setPrompt(event as Prompt); };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, []);

  const [, , steps] = SYSTEMS.find(([key]) => key === system)!;
  return (
    <section id="aplikacja" className="tm-windows px-5 pt-10 sm:px-6">
      <div className="tm-panel mx-auto max-w-4xl px-6 py-12 text-center">
        <h2 className="text-3xl font-black sm:text-5xl">Aplikacja TrapMasters</h2>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-white/80">Na komputer i telefon. Ta sama strona i to samo konto, więc wszystkie nowości masz od razu.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">{SYSTEMS.map(([key, label]) => <button key={key} type="button" className="tm-chip" data-noedit aria-pressed={system === key} onClick={() => setSystem(key)}>{label}</button>)}</div>
        <div className="mx-auto mt-6 max-w-xl rounded-xl border border-white/10 bg-black/30 p-5 text-left">
          <h3 className="text-xl font-bold">Instalacja z przeglądarki</h3>
          <p className="mt-1 text-sm text-white/60">Bez pobierania pliku, więc antywirus nie ma czego blokować.</p>
          {prompt && <button type="button" className="tm-btn mt-4" onClick={() => { void prompt.prompt(); setPrompt(null); }}>Zainstaluj teraz</button>}
          <ol className="mt-4 list-decimal space-y-2 pl-5">{steps.map((text) => <li key={text}>{text}</li>)}</ol>
        </div>
        {system === "windows" && <>
          <h3 className="mt-10 text-2xl font-bold">Pełna wersja na Windows</h3>
          <p className="mt-2 text-white/70">Ma dodatki do gry, których nie ma w przeglądarce.</p>
          <ul className="mx-auto mt-6 grid max-w-3xl gap-3 text-left sm:grid-cols-2">
            {EXTRAS.map(([icon, text]) => <li key={text} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-4"><span aria-hidden="true" className="w-9 shrink-0 text-center text-2xl">{icon}</span><span>{text}</span></li>)}
          </ul>
          <WindowsButton className="mt-8" />
          <p className="mx-auto mt-4 max-w-xl text-xs text-white/60">Windows 10 i 11. Ten plik jest nowy i nie ma płatnego podpisu, więc Windows albo antywirus może go zablokować. Wtedy zainstaluj aplikację z przeglądarki.</p>
        </>}
      </div>
    </section>
  );
}
