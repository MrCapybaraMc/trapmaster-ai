import type { Metadata } from "next";
import TopBar from "@/components/TopBar";
import CopyIp from "@/components/CopyIp";

export const metadata: Metadata = { title: "CapybarasSMP — TRAPMASTERS", description: "Polski serwer Minecraft Lifesteal SMP" };

const FEATURES = [
  ["❤️", "Lifesteal", "Za zabójstwo dostajesz serce przeciwnika. Stracisz wszystkie i odpadasz, aż ktoś użyje Księgi odrodzenia."],
  ["🦫", "Kapibary", "Oswajaj kapibary, które walczą u twojego boku."],
  ["📦", "Zrzuty", "Otwarcie odrzuca wszystkich wokół, a skrzynię bierze najszybszy."],
  ["📖", "Karnet", "150 poziomów i 750 zadań z nagrodami."],
  ["✨", "Kosmetyki", "100 aur, śladów, skrzydeł i koron, większość za darmo."],
  ["👑", "KING tygodnia", "Najaktywniejszy gracz tygodnia. Nie da się tego kupić."],
];

export default function CapybarasPage() {
  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <TopBar active="/capybarasmp" />
        <header className="tm-legend tm-legend-hero mb-8 px-6 py-14 text-center">
          <p className="text-5xl" aria-hidden="true">🦫</p>
          <h1 className="tm-legend-title mt-3 text-4xl font-black md:text-6xl">CapybarasSMP</h1>
          <p className="mx-auto mt-4 max-w-xl text-white/75">Polski Lifesteal SMP. Zabijasz i zabierasz serce, a po walce odpoczywasz z kapibarą.</p>
          <p className="mt-2 text-sm text-white/50">Java 1.21.x · konto nie musi być premium</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <CopyIp ip="CapybarasSmp.pl" />
            <a className="tm-btn" href="https://discord.gg/YPbJNKRJZp" target="_blank" rel="noreferrer">Discord serwera</a>
            <a className="tm-ghost" href="https://capybarasmp.vercel.app/" target="_blank" rel="noreferrer">Strona CapybarasSMP</a>
          </div>
        </header>
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(([icon, title, text]) => (
            <article key={title} className="tm-panel tm-lift p-5">
              <p className="text-3xl" aria-hidden="true">{icon}</p>
              <h2 className="mt-2 text-xl font-bold">{title}</h2>
              <p className="mt-2 text-sm text-white/75">{text}</p>
            </article>
          ))}
        </section>
        <p className="mt-6 text-center text-xs text-white/45">Aktualne rankingi, sklep i regulamin są na stronie serwera.</p>
      </div>
    </main>
  );
}
