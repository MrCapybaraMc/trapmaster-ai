// The Windows app: built from desktop/TrapMasters.cs, served as a plain file.
export const APP_FILE = "/app/TrapMasters-Setup.exe";

const EXTRAS = [
  ["📁", "Schematy trafiają same do folderu Litematiki"],
  ["📌", "Okno nad Minecraftem, także przezroczyste"],
  ["⌨️", "Ctrl + Alt + T chowa i pokazuje aplikację w trakcie gry"],
  ["🗔", "Mały tryb w rogu ekranu"],
];

function WindowsMark() {
  return <svg viewBox="0 0 9 9" className="tm-pixel h-5 w-5 shrink-0" aria-hidden="true" fill="currentColor"><path d="M0 0h4v4H0zM5 0h4v4H5zM0 5h4v4H0zM5 5h4v4H5z" /></svg>;
}

export function WindowsButton({ className = "" }: { className?: string }) {
  return <a href={APP_FILE} download className={`tm-btn tm-windows inline-flex items-center justify-center gap-3 px-8 py-4 ${className}`}><WindowsMark /><span>Pobierz na Windows</span></a>;
}

export default function WindowsApp() {
  return (
    <section id="aplikacja" className="tm-windows px-5 pt-10 sm:px-6">
      <div className="tm-panel mx-auto max-w-4xl px-6 py-12 text-center">
        <h2 className="text-3xl font-black sm:text-5xl">TrapMasters na Windows</h2>
        <p className="mx-auto mt-5 max-w-2xl text-lg leading-8 text-white/80">Ta sama strona i to samo konto, a do tego rzeczy, których nie ma w przeglądarce.</p>
        <ul className="mx-auto mt-8 grid max-w-3xl gap-3 text-left sm:grid-cols-2">
          {EXTRAS.map(([icon, text]) => <li key={text} className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/30 p-4"><span aria-hidden="true" className="w-9 shrink-0 text-center text-2xl">{icon}</span><span>{text}</span></li>)}
        </ul>
        <WindowsButton className="mt-8" />
        <p className="mx-auto mt-4 max-w-xl text-xs text-white/60">Windows 10 i 11. Aplikacja jest nowa i nie ma płatnego podpisu, więc Windows może o niej ostrzec.</p>
      </div>
    </section>
  );
}
