"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { createClient } from "../lib/supabase/client";

const LINKS = [
  ["/update-1", "Trapy"],
  ["/update-1/creators", "Trap Creators"],
  ["/update-1/designers", "Trap Designers"],
  ["/trapmaster-ai", "Dobierz trap"],
  ["/update-1/stats", "Rankingi"],
  ["/update-1/opinions", "Opinie"],
  ["/update-1/community", "Społeczność"],
  ["/update-1/player", "Profile"],
  ["/capybarasmp", "CapybarasSMP"],
  ["/account", "Konto"],
] as const;

type Notice = { id: string; title: string; body: string; href: string | null; read_at: string | null };

// Phones refuse "new Notification", there only the service worker may show one.
async function pop(title: string, body: string) {
  try {
    const worker = await navigator.serviceWorker?.getRegistration();
    if (worker) await worker.showNotification(title, { body, icon: "/icon-192.png" }); else new Notification(title, { body });
  } catch { /* the bell on the page still shows it */ }
}

export default function TopBar({ active }: { active: string }) {
  const [supabase] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [notices, setNotices] = useState<Notice[]>([]);
  const [creator, setCreator] = useState(false);
  const [artist, setArtist] = useState(false);
  // null: this account has no such switch
  const [alerts, setAlerts] = useState<boolean | null>(null);
  const [signedIn, setSignedIn] = useState(false);
  const [open, setOpen] = useState(false);
  const known = useRef<Set<string> | null>(null);

  useEffect(() => {
    let stopped = false;
    let userId = "";

    async function poll() {
      const { data } = await supabase.from("tm_notifications").select("id,title,body,href,read_at").order("created_at", { ascending: false }).limit(20);
      if (stopped || !data) return;
      const list = data as Notice[];
      // Pop a browser notification only for items that arrived while the page was open.
      if (known.current && "Notification" in window && Notification.permission === "granted") {
        list.filter((item) => !item.read_at && !known.current!.has(item.id)).slice(0, 3).forEach((item) => void pop(item.title, item.body));
      }
      known.current = new Set(list.map((item) => item.id));
      setNotices(list);
    }

    void supabase.auth.getSession().then(async ({ data }) => {
      userId = data.session?.user.id ?? "";
      if (!userId || stopped) return;
      setSignedIn(true);
      const { data: roles } = await supabase.from("user_roles").select("role").eq("user_id", userId);
      const mine = (roles ?? []).map((row: { role: string }) => row.role);
      setCreator(mine.some((role) => ["trapcreator", "owner"].includes(role)));
      setArtist(mine.some((role) => ["artist", "owner"].includes(role)));
      if (mine.some((role) => ["trapcreator", "admin", "headadmin", "owner"].includes(role))) {
        const { data: on, error } = await supabase.rpc("tm_review_alerts");
        if (!stopped && !error) setAlerts(on === true);
      }
      void poll();
    });
    let tick = 0;
    // A tab in the background asks four times less often.
    const timer = window.setInterval(() => { tick++; if (userId && (!document.hidden || tick % 4 === 0)) void poll(); }, 30000);
    return () => { stopped = true; window.clearInterval(timer); };
  }, [supabase]);

  async function switchAlerts() {
    const { data, error } = await supabase.rpc("tm_review_alerts", { p_on: !alerts });
    if (!error) setAlerts(data === true);
  }

  async function markAllRead() {
    const ids = notices.filter((item) => !item.read_at).map((item) => item.id);
    if (!ids.length) return;
    const now = new Date().toISOString();
    const { error } = await supabase.from("tm_notifications").update({ read_at: now }).in("id", ids);
    if (!error) setNotices((list) => list.map((item) => ({ ...item, read_at: item.read_at ?? now })));
  }

  const unread = notices.filter((item) => !item.read_at).length;
  const links = [...LINKS, ...(creator ? [["/update-1/chat", "Czat twórców"] as const] : []), ...(artist ? [["/update-1/studio", "Pracownia"] as const] : [])];

  return (
    <header className="tm-panel relative z-50 mb-8 flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <Link href="/" className="flex items-center"><Logo /></Link>
      <nav className="tm-nav flex flex-wrap items-center gap-2 text-sm">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="tm-chip" aria-pressed={active === href}>{label}</Link>
        ))}
        {signedIn ? (
          <button type="button" className="tm-chip" aria-expanded={open} onClick={() => setOpen(!open)}>
            🔔 {unread > 0 && <strong>{unread}</strong>}
          </button>
        ) : (
          <Link href="/login" className="tm-btn">Zaloguj się</Link>
        )}
      </nav>
      {open && (
        <div className="tm-panel absolute right-2 top-full mt-2 max-h-96 w-80 max-w-[90vw] overflow-y-auto p-4 text-sm">
          <div className="mb-3 flex flex-wrap gap-2">
            <button type="button" className="tm-chip" onClick={() => void markAllRead()}>Oznacz przeczytane</button>
            <button type="button" className="tm-chip" onClick={() => { if ("Notification" in window) void Notification.requestPermission(); }}>Włącz dymki</button>
            {alerts !== null && <button type="button" className="tm-chip" aria-pressed={alerts} onClick={() => void switchAlerts()}>{alerts ? "Powiadomienia o opiniach: włączone" : "Powiadomienia o opiniach: wyłączone"}</button>}
          </div>
          {notices.map((item) => (
            <Link key={item.id} href={item.href?.startsWith("/") && !item.href.startsWith("//") ? item.href : "/update-1/community"} className={`mb-2 block rounded-lg p-3 ${item.read_at ? "bg-white/5" : "bg-red-600/30"}`}>
              <strong className="block">{item.title}</strong>
              <span className="text-white/70">{item.body}</span>
            </Link>
          ))}
          {!notices.length && <p className="text-white/50">Brak powiadomień.</p>}
        </div>
      )}
    </header>
  );
}
