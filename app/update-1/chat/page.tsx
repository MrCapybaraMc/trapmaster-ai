"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/client";
import { useSessionGuard } from "@/components/useSessionGuard";
import { skinHead } from "@/lib/socials";

type Message = { id: number; user_id: string; account_nick: string | null; body: string; created_at: string };

export default function CreatorChatPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [userId, setUserId] = useState<string | null>(null);
  const [allowed, setAllowed] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const bottom = useRef<HTMLDivElement>(null);
  const lastId = messages.at(-1)?.id;
  const [faces, setFaces] = useState<Record<string, string | null>>({});

  useEffect(() => {
    void db?.rpc("tm_creator_directory").then(({ data }) => {
      setFaces(Object.fromEntries(((data ?? []) as { user_id: string; minecraft_username: string | null }[]).map((c) => [c.user_id, c.minecraft_username])));
    });
  }, [db]);

  const load = useCallback(async () => {
    const { data, error: failed } = await db.rpc("tm_creator_chat_history", { p_limit: 200 });
    if (failed) { setError(failed.message); return; }
    setError("");
    setMessages((data ?? []) as Message[]);
    // Reading the chat clears its notification.
    await db.from("tm_notifications").update({ read_at: new Date().toISOString() }).eq("kind", "creator_chat").is("read_at", null);
  }, [db]);

  useEffect(() => {
    void db.auth.getUser().then(async ({ data }) => {
      if (!data.user) { setUserId(""); return; }
      const { data: ok } = await db.rpc("tm_has_role", { p_roles: ["trapcreator", "owner"] });
      setUserId(data.user.id);
      setAllowed(ok === true);
    });
  }, [db]);

  useEffect(() => {
    if (!allowed) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 5000);
    return () => window.clearInterval(timer);
  }, [allowed, load]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: "nearest" }); }, [lastId]);

  useSessionGuard(db, ["trapcreator", "owner"], allowed, () => { setAllowed(false); setMessages([]); });

  async function send(event: FormEvent) {
    event.preventDefault();
    const text = body.trim();
    if (!text) return;
    const { error: failed } = await db.from("creator_chat_messages").insert({ user_id: userId, body: text });
    if (failed) { setError(failed.message); return; }
    setBody("");
    await load();
  }

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <TopBar active="/update-1/chat" />
        <h1 className="mb-4 text-4xl font-black">Czat Trap Creators</h1>
        {error && <p role="alert" className="tm-panel mb-4 p-3">{error}</p>}
        {userId === null ? <p>Sprawdzanie dostępu…</p> : !allowed ? (
          <p className="tm-panel p-8 text-center">Ten czat jest tylko dla Trap Creators i Ownera.</p>
        ) : (
          <section className="tm-panel p-4">
            <div className="h-[55vh] space-y-2 overflow-y-auto pr-2">
              {messages.map((m) => (
                <article key={m.id} className={`w-fit max-w-[85%] rounded-xl p-3 ${m.user_id === userId ? "ml-auto bg-red-800/70" : "bg-black/50"}`}>
                  <p data-noedit className="flex items-center gap-2 text-xs text-red-200">
                    {skinHead(faces[m.user_id]) && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={skinHead(faces[m.user_id])!} alt="" className="tm-face h-6 w-6" />
                    )}
                    {m.user_id === userId ? "Ty" : m.account_nick ?? "TrapCreator"} · {new Date(m.created_at).toLocaleString("pl-PL")}
                  </p>
                  <p data-noedit className="mt-1 whitespace-pre-wrap break-words">{m.body}</p>
                </article>
              ))}
              {!messages.length && <p className="text-white/50">Brak wiadomości.</p>}
              <div ref={bottom} />
            </div>
            <form onSubmit={send} className="mt-3 flex gap-2">
              <input className="tm-input" maxLength={4000} placeholder="Napisz wiadomość…" value={body} onChange={(e) => setBody(e.target.value)} />
              <button className="tm-btn">Wyślij</button>
            </form>
          </section>
        )}
      </div>
    </main>
  );
}
