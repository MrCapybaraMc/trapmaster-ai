"use client";

import { useEffect, useRef, useState } from "react";

const PLACES = [
  ["/", "Strona główna"], ["/update-1", "Trapy i schematy"], ["/trapmaster-ai", "Dobierz trap"], ["/update-1/creators", "Trap Creators"], ["/update-1/designers", "Trap Designers"],
  ["/capybarasmp", "CapybarasSMP"], ["/account", "Moje konto"], ["/update-1/community", "Społeczność"], ["/update-1/opinions", "Opinie"],
  ["/update-1/stats", "Rankingi"], ["/ogloszenia", "Ogłoszenia"], ["/aktualizacje", "Aktualizacje"], ["/forum", "Forum"],
  ["/update-1?c=open", "Otwarta biblioteka"], ["/update-1/player", "Profile graczy"], ["/update-1/studio", "Pracownia Artysty"],
];

// Ctrl+K (or Cmd+K) jumps to any page.
export default function QuickSearch() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else { setQuery(""); dialog.current?.showModal(); }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const found = PLACES.filter(([href, label]) => (label + (href === "/trapmaster-ai" ? " dopasuj mi trapy" : "")).toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <dialog ref={dialog} className="tm-panel m-auto mt-24 w-[28rem] max-w-[92vw] p-4 text-white backdrop:bg-black/70">
      <form onSubmit={(e) => { e.preventDefault(); if (found[0]) window.location.assign(found[0][0]); }}>
        <input className="tm-input" autoFocus placeholder="Szukaj strony…" value={query} onChange={(e) => setQuery(e.target.value)} />
      </form>
      <ul className="mt-3 grid gap-1">
        {found.map(([href, label]) => <li key={href}><a href={href} className="tm-ghost block">{label}</a></li>)}
      </ul>
    </dialog>
  );
}
