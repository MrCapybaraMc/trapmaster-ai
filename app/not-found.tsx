import Link from "next/link";

export default function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center px-4 text-center text-white">
      <section className="tm-panel max-w-lg p-10">
        <p className="text-6xl" aria-hidden="true">🕳️</p>
        <h1 className="mt-4 text-4xl font-black">404 — wpadłeś w trapa</h1>
        <p className="mt-3 text-white/70">Takiej strony nie ma. Wróć, zanim zamknie się wyjście.</p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/" className="tm-btn">Strona główna</Link>
          <Link href="/update-1" className="tm-ghost">Zobacz trapy</Link>
        </div>
      </section>
    </main>
  );
}
