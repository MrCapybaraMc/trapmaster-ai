"use client";

import { usePathname } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";
import { loadLanguage } from "../lib/translations";

// Applies translations and the Owner's text changes to whatever is on screen.
// Only text is ever written (never HTML), and the database lets only the Owner
// store changes.
const SKIP = "script,style,textarea,[data-noedit],[data-sitetext]";
const state = new WeakMap<Text, { original: string; written: string }>();
const hints = new WeakMap<Element, { original: string; written: string }>();

// The browser's own confirm, kept before it is replaced by a translating one.
const ask = typeof window === "undefined" ? () => false : window.confirm.bind(window);

export default function SiteText() {
  const path = usePathname() ?? "/";
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [language, setLanguage] = useState("");
  const [owner, setOwner] = useState(false);
  const [editing, setEditing] = useState(false);
  const [changes, setChanges] = useState<Map<string, string>>(new Map());
  const [message, setMessage] = useState("");

  const [base, setBase] = useState<{ language: string; map: Map<string, string> } | null>(null);

  const load = useCallback(async () => {
    if (!language) return;
    const { data } = await db.from("site_texts").select("original,replacement").eq("path", path).eq("lang", language);
    setChanges(new Map(((data ?? []) as { original: string; replacement: string }[]).map((r) => [r.original, r.replacement])));
  }, [db, path, language]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLanguage(localStorage.getItem("trapmasters-language") ?? "en");
    const onLanguage = (event: Event) => setLanguage((event as CustomEvent<string>).detail);
    window.addEventListener("trapmasters-language-change", onLanguage);
    void db.auth.getSession().then(async ({ data }) => {
      if (!data.session) return;
      const { data: ok } = await db.rpc("tm_has_role", { p_roles: ["owner"] });
      setOwner(ok === true);
    });
    return () => window.removeEventListener("trapmasters-language-change", onLanguage);
  }, [db]);

  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!language) return;
    let stopped = false;
    void loadLanguage(language).then((map) => {
      if (stopped) return;
      setBase({ language, map });
      window.dispatchEvent(new Event("trapmasters-language-ready"));
      // Browser questions are not part of the page, so they are translated here.
      window.confirm = (question) => ask(map.get(question ?? "") ?? question);
    }).catch(() => { delete document.documentElement.dataset.wait; });
    return () => { stopped = true; };
  }, [language]);

  useEffect(() => {
    if (!base) return;
    document.documentElement.lang = base.language;
    const map = new Map(base.map);
    changes.forEach((value, key) => map.set(key, value));

    function translate(current: string, memory: { original: string; written: string } | undefined) {
      // If the page itself changed the text, that is the new original.
      const original = memory && memory.written === current ? memory.original : current;
      const key = original.trim();
      const next = map.get(key);
      return { original, written: next === undefined ? original : original.replace(key, () => next) };
    }

    let frame = 0;
    function run() {
      frame = 0;
      delete document.documentElement.dataset.wait;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (!node.data.trim() || node.parentElement?.closest(SKIP)) continue;
        const next = translate(node.data, state.get(node));
        state.set(node, next);
        if (node.data !== next.written) node.data = next.written;
      }
      document.querySelectorAll("input[placeholder],textarea[placeholder]").forEach((element) => {
        const current = element.getAttribute("placeholder") ?? "";
        const next = translate(current, hints.get(element));
        hints.set(element, next);
        if (current !== next.written) element.setAttribute("placeholder", next.written);
      });
    }

    const schedule = () => { frame ||= requestAnimationFrame(run); };
    const observer = new MutationObserver(schedule);
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    schedule();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [base, changes, path]);

  useEffect(() => {
    if (!editing) return;
    async function onClick(event: MouseEvent) {
      const target = event.target as Element;
      if (target.closest("[data-sitetext]")) return;
      event.preventDefault();
      event.stopPropagation();
      const texts = Array.from(target.childNodes).filter((n): n is Text => n.nodeType === Node.TEXT_NODE && !!n.textContent?.trim());
      const node = texts[0];
      if (!node || target.closest(SKIP)) { setMessage("Kliknij bezpośrednio w napis. Treści graczy edytuje się w ich formularzach."); return; }
      const original = (state.get(node)?.original ?? node.data).trim();
      const value = window.prompt("Nowy tekst (puste pole przywraca oryginał):", node.data.trim());
      if (value === null) return;
      const row = { path, lang: language, original };
      const { error } = value.trim()
        ? await db.from("site_texts").upsert({ ...row, replacement: value.trim() }, { onConflict: "path,lang,original" })
        : await db.from("site_texts").delete().match(row);
      setMessage(error ? error.message : "Zapisano dla wszystkich.");
      if (!error) await load();
    }
    document.addEventListener("click", onClick, true);
    document.documentElement.dataset.editing = "on";
    return () => {
      document.removeEventListener("click", onClick, true);
      delete document.documentElement.dataset.editing;
    };
  }, [editing, db, path, language, load]);

  if (!owner) return null;
  return (
    <div data-sitetext className="fixed bottom-28 left-5 z-[100] max-w-xs text-sm text-white">
      {editing && <p role="status" className="tm-panel mb-2 p-3">{message || "Kliknij dowolny napis, żeby go zmienić."}</p>}
      <button type="button" className="tm-btn" aria-pressed={editing} onClick={() => { setEditing(!editing); setMessage(""); }}>
        {editing ? "✓ Zakończ edycję" : "✏️ Edytuj stronę"}
      </button>
    </div>
  );
}
