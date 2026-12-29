"use client";

import { useEffect, useState } from "react";
import { createClient } from "../lib/supabase/client";

export default function AccountBanGuard({ children }: { children: React.ReactNode }) {
  const [blocked, setBlocked] = useState(false);
  const [ban, setBan] = useState<{ reason: string; expires_at: string | null } | null>(null);

  useEffect(() => {
    const supabase = createClient();
    let active = true;

    async function withTimeout<T>(promise: PromiseLike<T>, ms = 5000): Promise<T> {
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      try {
        return await Promise.race([
          Promise.resolve(promise),
          new Promise<T>((_, reject) => {
            timeoutId = setTimeout(() => reject(new Error("Access check timed out")), ms);
          }),
        ]);
      } finally {
        if (timeoutId) clearTimeout(timeoutId);
      }
    }

    async function checkAccount() {
      try {
        const { data: sessionData } = await withTimeout(supabase.auth.getSession());
        if (!sessionData.session?.user) {
          if (active) setBlocked(false);
          return;
        }

        const { data, error } = await withTimeout(
          supabase.rpc("is_trapmasters_account_suspended")
        );
        if (active) setBlocked(!error && data === true);
        if (data === true) {
          const { data: rows } = await withTimeout(supabase.rpc("tm_my_ban"));
          if (active) setBan((rows as { reason: string; expires_at: string | null }[] | null)?.[0] ?? null);
        }
      } catch (error) {
        console.error("Account suspension check failed:", error);
        // Keep the site usable if the optional client-side check is unavailable.
        // Suspended users remain restricted by the server-side Data API check.
        if (active) setBlocked(false);
      }
    }

    void checkAccount();
    const { data: authListener } = supabase.auth.onAuthStateChange(() => {
      // Run after the auth callback returns to avoid holding Supabase's auth lock.
      queueMicrotask(() => {
        if (active) void checkAccount();
      });
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  if (blocked) {
    return (
      <main className="min-h-screen bg-background text-white grid place-items-center p-6">
        <section className="max-w-lg rounded-3xl border border-red-400/30 bg-white/5 p-8 text-center">
          <h1 className="text-3xl font-black">Dostęp do konta zablokowany</h1>
          <p className="mt-4 text-gray-300">To konto nie ma obecnie dostępu do strony TrapMasters. Jeśli uważasz, że to pomyłka, skontaktuj się z administracją.</p>
          {ban && <dl className="mt-5 grid gap-2 rounded-lg bg-black/30 p-4 text-left">
            {ban.reason && <div><dt className="text-sm text-gray-300">Powód</dt><dd data-noedit className="break-words">{ban.reason}</dd></div>}
            <div><dt className="text-sm text-gray-300">Koniec blokady</dt><dd>{ban.expires_at ? <span data-noedit>{new Date(ban.expires_at).toLocaleString()}</span> : "Bez terminu"}</dd></div>
          </dl>}
          <button onClick={() => createClient().auth.signOut({ scope: "local" })} className="mt-7 rounded-xl bg-white/10 px-5 py-3 font-bold hover:bg-white/20">Wyloguj</button>
        </section>
      </main>
    );
  }

  // Do not gate initial rendering on a network request. The check runs in the
  // background; server-side API protection remains authoritative.
  return <>{children}</>;
}
