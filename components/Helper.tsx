"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "../lib/supabase/client";
import { say, type HelperKey, type Lang } from "../lib/helperTexts";
import { BUILTIN_SCHEMATICS } from "../lib/schematics";
import { dictionary } from "../lib/translations";
import { ANY_SELECTION, trapMatches, variantTexts, type Selection, type Trap } from "../lib/traps";

// A helper that runs entirely in the browser: it matches the question against the
// site map and the published traps. No outside AI service, no cost, no keys.
type Line = { mine?: boolean; text?: string; key?: HelperKey; links?: [string, string][] };

const PAGES: [RegExp, string, string][] = [
  [/schemat|schematic|pobra|download|herunter|descarg|télécharg|schém|схем|завантаж|trapy|traps|fallen|trampas|pièges|пастк/i, "/update-1", "Trapy"],
  [/creator|twórc|tworc|ersteller|creador|créateur|автор/i, "/update-1/creators", "Trap Creators"],
  [/dobierz|dobór|item|picker|wählen|elegir|choisir|підібр/i, "/trapmaster", "Dobierz trap"],
  [/konto|account|profil|cuenta|compte|акаунт|avatar|nick/i, "/account", "Konto"],
  [/logow|zaloguj|rejestr|log ?in|sign ?up|anmeld|sesión|connexion|увійти/i, "/login", "Zaloguj się"],
  [/forum|społecz|spolecz|community|propozyc|współpr|comunidad|спільнот/i, "/update-1/community", "Społeczność"],
  [/opini|ocen|rate|review|bewert|відгук/i, "/update-1/opinions", "Opinie"],
  [/ranking|statyst|stats|statist|статист/i, "/update-1/stats", "Statystyki"],
  [/ogłosz|oglosz|announce|ankünd|anunci|annonce|оголош/i, "/ogloszenia", "Ogłoszenia"],
  [/aktualiz|update|nowo|novedad|оновл/i, "/aktualizacje", "Aktualizacje"],
];

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const winner = (board: string[]) => LINES.map(([a, b, c]) => board[a] && board[a] === board[b] && board[a] === board[c] ? board[a] : "").find(Boolean) ?? "";
const empty = (board: string[]) => board.flatMap((v, i) => (v ? [] : [i]));

function score(board: string[], turn: "X" | "O"): number {
  const won = winner(board);
  if (won) return won === "O" ? 1 : -1;
  const free = empty(board);
  if (!free.length) return 0;
  const results = free.map((i) => { const next = [...board]; next[i] = turn; return score(next, turn === "O" ? "X" : "O"); });
  return turn === "O" ? Math.max(...results) : Math.min(...results);
}

function reply(board: string[]) {
  const free = empty(board);
  // Now and then pick any square, so that the player can win.
  if (Math.random() < 0.25) return free[Math.floor(Math.random() * free.length)];
  return free.map((i) => { const next = [...board]; next[i] = "O"; return [score(next, "X"), i] as const; }).sort((a, b) => b[0] - a[0])[0][1];
}

function selectionFrom(q: string): Selection | null {
  const s = { ...ANY_SELECTION };
  let found = false;
  if (/nether|незерит/.test(q)) { s.armor = "Netherite 4/3"; found = true; }
  else if (/(diax|diament|diamond|diamant|алмаз)/.test(q)) { s.armor = /(bez|without|ohne|sin|sans|без).{0,6}(ench|зач)/.test(q) ? "Diax bez enchantów" : "Diax zbroja 4/3"; found = true; }
  const flag = (word: string) => !new RegExp(`(bez|brak|no |without|ohne|keine?|sin|sans|без)\\s*\\S{0,3}(${word})`).test(q);
  if (/totem|tótem|тотем/.test(q)) { s.totems = flag("totem|tótem|тотем") ? "yes" : "no"; found = true; }
  if (/puller/.test(q)) { s.puller = flag("puller") ? "yes" : "no"; found = true; }
  if (/feather|piór|pior|federfall|pluma|chute/.test(q)) { s.feather = flag("feather|piór|pior|federfall|pluma|chute") ? "yes" : "no"; found = true; }
  return found ? s : null;
}

export default function Helper() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [open, setOpen] = useState(false);
  const [lang, setLang] = useState<Lang>("pl");
  const [input, setInput] = useState("");
  const [lines, setLines] = useState<Line[]>([{ key: "hello" }]);
  const [board, setBoard] = useState<string[] | null>(null);
  const traps = useRef<Trap[]>([]);
  const end = useRef<HTMLDivElement>(null);

  // Guests get the public list; accounts get the same list the library shows.
  const learn = useCallback(async () => {
    const { data: session } = await db.auth.getSession();
    const { data } = session.session
      ? await db.from("traps").select("*").eq("published", true).order("created_at", { ascending: false })
      : await db.rpc("tm_public_traps");
    if (data) traps.current = data as Trap[];
  }, [db]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLang((localStorage.getItem("trapmasters-language") ?? "pl") as Lang);
    const onLanguage = (event: Event) => setLang((event as CustomEvent<Lang>).detail);
    window.addEventListener("trapmasters-language-change", onLanguage);
    return () => window.removeEventListener("trapmasters-language-change", onLanguage);
  }, []);

  // While the chat is open, newly published traps are picked up every 30 seconds.
  useEffect(() => {
    if (!open) return;
    void learn();
    const timer = window.setInterval(() => void learn(), 30000);
    return () => window.clearInterval(timer);
  }, [open, learn]);

  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [lines, board, open]);

  function answer(question: string): Line[] {
    const q = question.toLowerCase();
    if (/k[óo]łko|krzy[żz]yk|tic.?tac|morpion|tres en raya|хрестик|zagra|\bgra(my)?\b|\bplay\b/.test(q)) {
      setBoard(Array(9).fill(""));
      return [{ key: "play" }];
    }
    const out: Line[] = [];
    const chosen = selectionFrom(q);
    const named = traps.current.filter((t) => t.title.length > 2 && q.includes(t.title.toLowerCase()));
    if (named.length) {
      return named.slice(0, 2).map((t) => ({ text: [t.title, t.description, ...variantTexts(t, chosen ?? ANY_SELECTION)].join("\n"), links: [["/update-1", "Trapy"]] }));
    }
    if (chosen) {
      if (chosen.totems === "yes") out.push({ key: "totems" });
      if (chosen.armor.startsWith("Netherite")) out.push({ key: "netherite" });
      if (chosen.feather === "yes") out.push({ key: "feather" });
      const fit = traps.current.filter((t) => t.collection === "traps" && trapMatches(t, chosen)).slice(0, 3);
      const query = new URLSearchParams(chosen).toString();
      if (fit.length) {
        out.push({ key: "recommend" });
        fit.forEach((t) => out.push({ text: `• ${t.title}: ${[t.description, ...variantTexts(t, chosen)].join(" ").slice(0, 220)}` }));
        out.push({ links: [[`/update-1?${query}`, "Trapy"]] });
      } else out.push({ key: "none", links: [[`/update-1?${query}`, "Trapy"]] });
      return out;
    }
    if (/strateg|taktyk|porad|jak (z?łapa|trapowa|budowa)|tip|how to|wie fange|cómo|comment|як/.test(q)) return [{ key: "strategy" }];
    if (/capybar|kapibar|serwer|server|\bip\b|lifesteal/.test(q)) return [{ key: "capybara", links: [["/capybarasmp", "CapybarasSMP"]] }];
    if (/discord|dc\b/.test(q)) return [{ key: "here", links: [["https://discord.gg/sJaBPzx36", "Discord TrapMasters"], ["https://discord.gg/YPbJNKRJZp", "Discord CapybarasSMP"]] }];
    if (/ustawie|motyw|kolor|język|jezyk|czcion|setting|theme|language|einstell|ajustes|réglage|налаштув/.test(q)) return [{ text: "⚙️ ↘" }];
    const railgun = /railgun|piston|webtrap|pizza|dripstone|voodoo/.exec(q);
    if (railgun) {
      const files = BUILTIN_SCHEMATICS.filter((f) => f.toLowerCase().includes(railgun[0])).map((f) => "• " + f.split("/")[1].replace(".litematic", ""));
      if (files.length) return [{ text: files.join("\n"), links: [["/update-1", "Trapy"]] }];
    }
    const pages = PAGES.filter(([pattern]) => pattern.test(q)).slice(0, 3).map(([, href, label]) => [href, label] as [string, string]);
    return pages.length ? [{ key: "here", links: pages }] : [{ key: "unknown" }];
  }

  function ask(text: string) {
    if (!text.trim()) return;
    const answers = answer(text.trim());
    setLines((all) => [...all, { mine: true, text: text.trim() }, ...answers].slice(-40));
    setInput("");
  }

  function move(index: number) {
    if (!board || board[index] || winner(board)) return;
    const next = [...board];
    next[index] = "X";
    if (!winner(next) && empty(next).length) next[reply(next)] = "O";
    setBoard(next);
    const won = winner(next);
    if (won || !empty(next).length) setLines((all) => [...all, { key: won === "X" ? "win" : won === "O" ? "lose" : "draw" }]);
  }

  return (
    <div data-noedit className="fixed bottom-5 left-5 z-[101] text-sm text-white">
      {open && (
        <section className="tm-panel mb-3 flex h-[72vh] w-80 max-w-[90vw] flex-col p-3" aria-label={say(lang, "title")}>
          <header className="mb-2 flex items-center justify-between">
            <h2 className="font-bold">{say(lang, "title")}</h2>
            <button type="button" className="tm-ghost" aria-label="✕" onClick={() => setOpen(false)}>✕</button>
          </header>
          <div className="flex-1 space-y-2 overflow-y-auto pr-1" aria-live="polite">
            {lines.map((line, i) => (
              <div key={i} className={`w-fit max-w-[92%] whitespace-pre-wrap break-words rounded-xl p-2 ${line.mine ? "ml-auto bg-red-800/70" : "bg-black/50"}`}>
                {line.key ? say(lang, line.key) : line.text}
                {line.links?.map(([href, label]) => (
                  <a key={href} href={href} className="tm-chip mr-1 mt-1 inline-block" {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{say(lang, "open")}: {dictionary(lang).get(label) ?? label}</a>
                ))}
              </div>
            ))}
            {board && (
              <div>
                <div className="grid w-40 grid-cols-3 gap-1">
                  {board.map((cell, i) => <button key={i} type="button" aria-label={`${i + 1} ${cell}`} className="tm-ghost h-12 text-xl font-bold" onClick={() => move(i)}>{cell}</button>)}
                </div>
                <button type="button" className="tm-chip mt-2" onClick={() => setBoard(Array(9).fill(""))}>{say(lang, "again")}</button>
              </div>
            )}
            <div ref={end} />
          </div>
          <div className="my-2 flex shrink-0 gap-1 overflow-x-auto pb-1">
            {(["chipWhere", "chipTrap", "chipStrategy", "chipGame"] as const).map((key) => (
              <button key={key} type="button" className="tm-chip shrink-0 !text-[11px]" onClick={() => ask(say(lang, key))}>{say(lang, key)}</button>
            ))}
          </div>
          <form className="flex gap-2" onSubmit={(e: FormEvent) => { e.preventDefault(); ask(input); }}>
            <input className="tm-input" maxLength={300} value={input} placeholder={say(lang, "input")} onChange={(e) => setInput(e.target.value)} />
            <button className="tm-btn">{say(lang, "send")}</button>
          </form>
        </section>
      )}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={say(lang, "title")} className="tm-btn grid h-14 w-14 place-items-center !rounded-xl !p-0">
        <svg viewBox="0 0 11 10" className="tm-pixel h-7 w-7" aria-hidden="true">
          <rect x="0" y="0" width="11" height="7" fill="#fff" /><rect x="2" y="7" width="3" height="1.05" fill="#fff" /><rect x="2" y="8" width="1.05" height="2" fill="#fff" />
          {[2, 5, 8].map((x) => <rect key={x} x={x} y="3" width="1.2" height="1.2" fill="#450a0a" />)}
        </svg>
      </button>
    </div>
  );
}
