import Logo from "./Logo";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative z-10 mt-auto border-t border-red-500/20 bg-black/60 px-6 pb-28 pt-8 text-sm text-white/70">
      <div className="mx-auto grid max-w-5xl gap-6 sm:grid-cols-3">
        <div>
          <p><Logo /></p>
          <p className="mt-2">Trapy i schematy Minecraft.</p>
          <p className="mt-2 text-xs text-white/45">Ctrl + K — szybkie szukanie</p>
        </div>
        <nav className="grid gap-1" aria-label="Strony">
          <Link href="/update-1">Trapy i schematy</Link>
          <Link href="/update-1/creators">Trap Creators</Link>
          <Link href="/update-1/designers">Trap Designers i usuwanie trapów</Link>
          <Link href="/capybarasmp">CapybarasSMP</Link>
          <Link href="/#aplikacja" className="tm-windows">TrapMasters na Windows</Link>
        </nav>
        <div className="grid content-start gap-1">
          <a href="https://discord.gg/YPbJNKRJZp" target="_blank" rel="noreferrer">Discord</a>
          <a href="https://www.youtube.com/@MrCapybara-s" target="_blank" rel="noreferrer">YouTube</a>
        </div>
      </div>
      <p className="mt-6 text-center text-xs text-white/40">Projekt niezależny. Nie jesteśmy powiązani z Mojang ani Microsoft.</p>
      <p className="mt-2 text-center text-xs text-white/50"><Link href="/regulamin">Regulamin i prywatność</Link></p>
    </footer>
  );
}
