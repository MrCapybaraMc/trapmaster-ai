"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import type { createClient } from "../lib/supabase/client";

// Accounts for the staff: who is who, bans, and for the Owner and HeadAdmins
// taking back what an account did in a chosen time.
type Db = ReturnType<typeof createClient>;
type Account = { user_id: string; nickname: string | null; email: string; created_at: string; roles: string[]; banned: boolean; ban_reason: string | null; ban_until: string | null; manageable: boolean };
type Action = { id: number; at: string; table_name: string; op: "INSERT" | "UPDATE" | "DELETE"; label: string; undone: boolean; total: number };

const TABLES: Record<string, string> = {
  traps: "trap", trap_reviews: "opinia o trapie", tm_creator_reviews: "opinia o twórcy", tm_site_reviews: "opinia o stronie", tm_opinions: "opinia", forum_posts: "post na forum",
  trap_proposals: "propozycja trapa", site_proposals: "propozycja zmiany strony", trap_bug_reports: "zgłoszenie błędu", collaboration_applications: "współpraca", recruitment_applications: "rekrutacja",
  creator_chat_messages: "wiadomość na czacie", creator_profiles: "karta twórcy", profiles: "profil", site_texts: "tekst na stronie", tm_events: "wydarzenie", tm_partners: "partner", tm_announcements: "ogłoszenie",
  site_announcements: "ogłoszenie", tm_trap_notes: "ukryta notatka trapa", support_tickets: "ticket", tm_admin_replies: "odpowiedź administracji", user_roles: "ranga", account_suspensions: "ban", tm_assistant_access: "dostęp do asystenta", tm_hidden_files: "ukryty schemat",
};
const OPS = { INSERT: "dodanie", UPDATE: "zmiana", DELETE: "usunięcie" };
const LENGTHS: [string, string][] = [["1", "1 dzień"], ["7", "7 dni"], ["30", "30 dni"], ["", "na zawsze"]];
const when = (text: string) => new Date(text).toLocaleString("pl-PL", { dateStyle: "short", timeStyle: "short" });
// The value of a date field in the reader's own time zone.
const local = (date: Date) => new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
// A moment that many hours ago; "now" gets a minute more, so the newest action fits.
const ago = (hours: number) => local(new Date(Date.now() - hours * 3600000 + (hours ? 0 : 60000)));

function Undo({ db, account, onDone }: { db: Db; account: Account; onDone: (text: string) => void }) {
  const [from, setFrom] = useState(() => ago(24));
  const [to, setTo] = useState(() => ago(0));
  const [actions, setActions] = useState<Action[] | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const range = () => ({ p_user: account.user_id, p_from: new Date(from).toISOString(), p_to: new Date(to).toISOString() });
  const last = (hours: number) => { setFrom(ago(hours)); setTo(ago(0)); setActions(null); };

  async function look(event?: FormEvent) {
    event?.preventDefault();
    if (!from || !to || from >= to) { setNote("Podaj poprawny zakres czasu."); return; }
    setBusy(true);
    const { data, error } = await db.rpc("tm_user_actions", range());
    setBusy(false);
    setNote(error?.message ?? "");
    setActions((data ?? []) as Action[]);
  }
  const count = actions?.[0]?.total ?? 0;
  async function undo() {
    if (!window.confirm(`Cofnąć ${count} akcji konta ${account.nickname ?? "bez nicku"} od ${when(from)} do ${when(to)}?`)) return;
    setBusy(true);
    const { data, error } = await db.rpc("tm_undo_actions", range());
    setBusy(false);
    if (error) { setNote(error.message); return; }
    const result = data as { done: number; skipped: number; failed: number; why: string | null };
    onDone(`Cofnięto: ${result.done}.${result.skipped ? ` Pominięto: ${result.skipped}.` : ""}${result.failed ? ` Nie udało się: ${result.failed} (${result.why}).` : ""}`);
    await look();
  }

  return (
    <div className="grid w-full gap-3 border-t border-white/10 pt-3">
      <form onSubmit={(e) => void look(e)} className="flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">Od<input type="datetime-local" className="tm-input" value={from} onChange={(e) => { setFrom(e.target.value); setActions(null); }} /></label>
        <label className="grid gap-1 text-sm">Do<input type="datetime-local" className="tm-input" value={to} onChange={(e) => { setTo(e.target.value); setActions(null); }} /></label>
        <button className="tm-btn" disabled={busy}>Pokaż akcje</button>
      </form>
      <div className="flex flex-wrap gap-2">{([[1, "Ostatnia godzina"], [24, "Ostatnie 24 godziny"], [168, "Ostatnie 7 dni"]] as const).map(([hours, label]) => <button key={hours} type="button" className="tm-chip" onClick={() => last(hours)}>{label}</button>)}</div>
      {note && <p role="alert">{note}</p>}
      {actions && !actions.length && <p className="text-white/60">Brak zapisanych akcji w tym czasie.</p>}
      {!!actions?.length && <>
        <ul data-noedit className="grid max-h-72 gap-1 overflow-y-auto text-sm">
          {actions.map((a) => <li key={a.id} className={`flex gap-3 rounded-md bg-black/25 px-3 py-2 ${a.undone ? "line-through opacity-50" : ""}`}><time className="shrink-0 text-white/60">{when(a.at)}</time><span className="min-w-0 break-words">{OPS[a.op]}: {TABLES[a.table_name] ?? a.table_name}{a.label && <span className="text-white/60"> – {a.label}</span>}</span></li>)}
        </ul>
        <button type="button" className="tm-btn justify-self-start" disabled={busy || !count} onClick={() => void undo()}>Cofnij te akcje ({count})</button>
      </>}
    </div>
  );
}

export default function AdminAccounts({ db, power }: { db: Db; power: boolean }) {
  const [list, setList] = useState<Account[]>([]);
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<{ id: string; what: "ban" | "undo" } | null>(null);
  const [reason, setReason] = useState("");
  const [days, setDays] = useState("7");
  const [message, setMessage] = useState("");

  const load = useCallback(async (text: string) => {
    const { data, error } = await db.rpc("tm_admin_accounts", { p_search: text.trim() });
    if (error) setMessage(error.message);
    setList((data ?? []) as Account[]);
  }, [db]);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { void load(""); }, [load]);

  async function ban(event: FormEvent, account: Account) {
    event.preventDefault();
    const { error } = await db.rpc("tm_ban_account", { p_user: account.user_id, p_reason: reason, p_days: days ? Number(days) : null });
    setMessage(error ? error.message : `Zbanowano: ${account.nickname ?? account.email}.`);
    if (!error) { setOpen(null); setReason(""); await load(search); }
  }
  async function unban(account: Account) {
    if (!window.confirm(`Odbanować konto ${account.nickname ?? account.email}?`)) return;
    const { error } = await db.rpc("tm_unban_account", { p_user: account.user_id });
    setMessage(error ? error.message : "Konto odbanowane.");
    if (!error) await load(search);
  }
  const toggle = (id: string, what: "ban" | "undo") => setOpen(open?.id === id && open.what === what ? null : { id, what });

  return (
    <section className="space-y-3">
      <p className="text-sm text-white/60">E-maile widzi tylko administracja (Admin i wyżej). Inni gracze widzą sam nick.</p>
      <form onSubmit={(e) => { e.preventDefault(); setMessage(""); void load(search); }} className="flex flex-col gap-2 sm:flex-row"><input className="tm-input" placeholder="Szukaj po nicku lub e-mailu" value={search} onChange={(e) => setSearch(e.target.value)} /><button className="tm-btn">Szukaj</button></form>
      {message && <p role="status" className="rounded-lg bg-white/10 p-3">{message}</p>}
      {list.map((a) => (
        <article key={a.user_id} className="flex flex-wrap items-center gap-3 rounded-lg bg-white/5 p-4">
          <div data-noedit className="min-w-0 flex-1">
            <strong>{a.nickname ?? "(bez nicku)"}</strong>
            <span className="block break-all text-sm text-white/60">{a.email}</span>
            <span className="block text-xs text-white/60">{a.roles.join(", ") || "gracz"}, od {new Date(a.created_at).toLocaleDateString("pl-PL")}</span>
            {a.banned && <span className="mt-1 block text-sm text-red-300">Zbanowane {a.ban_until ? `do ${when(a.ban_until)}` : "na zawsze"}. Powód: {a.ban_reason || "nie podano"}</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {a.manageable && (a.banned ? <button type="button" className="tm-ghost" onClick={() => void unban(a)}>Odbanuj</button> : <button type="button" className="tm-ghost" aria-expanded={open?.id === a.user_id && open.what === "ban"} onClick={() => toggle(a.user_id, "ban")}>Zbanuj</button>)}
            {power && <button type="button" className="tm-ghost" aria-expanded={open?.id === a.user_id && open.what === "undo"} onClick={() => toggle(a.user_id, "undo")}>Cofnij akcje</button>}
          </div>
          {open?.id === a.user_id && open.what === "ban" && (
            <form onSubmit={(e) => void ban(e, a)} className="flex w-full flex-wrap items-end gap-2 border-t border-white/10 pt-3">
              <label className="grid min-w-52 flex-1 gap-1 text-sm">Powód (zobaczy go ta osoba)<input className="tm-input" required minLength={3} maxLength={300} value={reason} onChange={(e) => setReason(e.target.value)} /></label>
              <label className="grid gap-1 text-sm">Na jak długo<select className="tm-input" value={days} onChange={(e) => setDays(e.target.value)}>{LENGTHS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <button className="tm-btn">Zbanuj konto</button>
            </form>
          )}
          {open?.id === a.user_id && open.what === "undo" && <Undo db={db} account={a} onDone={(text) => { setMessage(text); void load(search); }} />}
        </article>
      ))}
      {!list.length && <p className="rounded-lg bg-white/5 p-5 text-white/60">Brak kont.</p>}
    </section>
  );
}
