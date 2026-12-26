"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";
import Logo from "./Logo";

type State = { open: boolean; opens_at: string | null; now: string };
const INSIDE = ["owner", "headadmin", "admin", "trapcreator"];
// Signing in must stay possible, also for the Owner on a new device.
const ALWAYS = /^\/(login|reset-password)(\/|$)/;

// Before the launch visitors see a countdown instead of the pages. It opens by
// itself at the chosen time, and stays open whenever the state cannot be read.
export default function LaunchGate({ children }: { children: React.ReactNode }) {
  const [wait, setWait] = useState<{ until: number | null; shift: number } | null>(null);
  const [now, setNow] = useState(0);
  const [free, setFree] = useState(false);

  const check = useCallback(async () => {
    const db = createClient();
    const { data } = await db.rpc("tm_launch_state");
    const state = data as State | null;
    if (!state || state.open) { setWait(null); return; }
    const { data: session } = await db.auth.getSession();
    if (session.session) {
      const { data: roles } = await db.from("user_roles").select("role").eq("user_id", session.session.user.id);
      if (roles?.some((row: { role: string }) => INSIDE.includes(row.role))) { setWait(null); return; }
    }
    setNow(Date.now());
    setFree(ALWAYS.test(window.location.pathname));
    setWait({ until: state.opens_at ? Date.parse(state.opens_at) : null, shift: Date.parse(state.now) - Date.now() });
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void check();
    const { data } = createClient().auth.onAuthStateChange((event) => { if (event === "SIGNED_IN" || event === "SIGNED_OUT") queueMicrotask(() => void check()); });
    return () => data.subscription.unsubscribe();
  }, [check]);

  useEffect(() => {
    if (!wait) return;
    let tick = 0;
    const timer = window.setInterval(() => {
      setNow(Date.now());
      setFree(ALWAYS.test(window.location.pathname));
      tick++;
      const due = wait.until !== null && Date.now() + wait.shift >= wait.until;
      if (due ? tick % 3 === 0 : tick % 60 === 0) void check();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [wait, check]);

  if (!wait || free) return <>{children}</>;
  const left = wait.until === null ? null : Math.max(0, Math.floor((wait.until - now - wait.shift) / 1000));
  return (
    <main className="grid min-h-screen place-items-center px-4 py-16 text-center text-white">
      <section className="tm-legend tm-legend-hero w-full max-w-3xl px-5 py-14">
        <Logo className="h-28 w-28" />
        <h1 className="tm-legend-title mt-6 text-4xl font-black sm:text-6xl">TRAPMASTERS</h1>
        <p className="mt-4 text-xl">Startujemy już niedługo</p>
        {left !== null && (
          <div className="mx-auto mt-8 grid max-w-xl grid-cols-4 gap-2 sm:gap-4" role="timer">
            {([[Math.floor(left / 86400), "dni"], [Math.floor(left / 3600) % 24, "godz."], [Math.floor(left / 60) % 60, "min"], [left % 60, "sek"]] as [number, string][]).map(([value, label]) => (
              <div key={label} className="tm-panel px-1 py-4"><strong data-noedit className="block text-3xl tabular-nums sm:text-5xl">{String(value).padStart(2, "0")}</strong><span className="text-sm text-white/70">{label}</span></div>
            ))}
          </div>
        )}
        <p className="mt-8 text-white/70">{left === null ? "Administracja ogłosi datę startu." : "Strona otworzy się sama, gdy licznik dojdzie do zera."}</p>
        <a href="/login" className="tm-ghost mt-6 inline-block">Logowanie dla administracji</a>
      </section>
    </main>
  );
}

// Shown to the Owner in Settings.
export function LaunchControl() {
  const [state, setState] = useState<State | null>(null);
  const [date, setDate] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => { void createClient().rpc("tm_launch_state").then(({ data }) => setState(data as State | null)); }, []);

  async function save(closed: boolean, at: string | null) {
    if (closed && !window.confirm("Zamknąć stronę dla wszystkich poza administracją i Trap Creators?")) return;
    const { data, error } = await createClient().rpc("tm_set_launch", { p_closed: closed, p_opens_at: at });
    if (!error) setState(data as State);
    setMessage(error ? error.message : closed ? "Start zaplanowany." : "Strona działa dla wszystkich.");
  }

  return (
    <div className="mb-4 grid gap-3 text-sm">
      <p className="rounded-lg bg-black/30 p-3">{!state ? "Ładowanie..." : state.open ? "Strona jest otwarta dla wszystkich." : "Strona jest zamknięta. Wchodzi tylko administracja i Trap Creators."}</p>
      {state && !state.open && state.opens_at && <p><span>Zaplanowany start:</span> <strong data-noedit>{new Date(state.opens_at).toLocaleString()}</strong></p>}
      <button type="button" className="tm-btn" disabled={!state || state.open} onClick={() => void save(false, null)}>🚀 Uruchom stronę teraz</button>
      <label className="grid gap-1"><span className="text-white/60">Data i godzina startu</span><input type="datetime-local" className="tm-input" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="tm-ghost" disabled={!date} onClick={() => { const at = new Date(date); if (!(at.getTime() > Date.now())) { setMessage("Wybierz datę w przyszłości."); return; } void save(true, at.toISOString()); }}>Zamknij do tej daty</button>
        <button type="button" className="tm-ghost" onClick={() => void save(true, null)}>Zamknij bez daty</button>
      </div>
      {message && <p role="status">{message}</p>}
    </div>
  );
}
