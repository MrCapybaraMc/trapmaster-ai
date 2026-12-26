"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Reviews, { ScoreLine, useScores } from "@/components/Ratings";
import TopBar from "@/components/TopBar";
import { createClient } from "@/lib/supabase/client";

type Opinion = { id: string; nick: string; body: string; created_at: string };

export default function OpinionsPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [scores, refresh] = useScores(db);
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [staff, setStaff] = useState(false);
  const [older, setOlder] = useState<Opinion[]>([]);

  useEffect(() => {
    void db.auth.getUser().then(async ({ data }) => {
      setSignedIn(!!data.user);
      if (!data.user) return;
      const { data: ok } = await db.rpc("tm_has_role", { p_roles: ["admin", "headadmin", "owner"] });
      setStaff(ok === true);
    });
    // Opinions written before star ratings existed.
    void db.rpc("tm_reviews", { p_kind: "opinion", p_target: null }).then(({ data }) => setOlder((data ?? []) as Opinion[]));
  }, [db]);

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-4xl">
        <TopBar active="/update-1/opinions" />
        <h1 className="text-4xl font-black">Opinie o TrapMasters</h1>
        <p className="mb-6 mt-2 text-white/70">Oceń stronę od 1 do 10 gwiazdek i napisz, co o niej myślisz.</p>
        <section className="tm-panel mb-6 grid gap-4 p-5">
          <ScoreLine score={scores.site} />
          {signedIn !== null && <Reviews db={db} kind="site" signedIn={signedIn} staff={staff} onChange={() => void refresh()} />}
        </section>
        {!!older.length && (
          <section className="tm-panel mb-6 grid gap-3 p-5">
            <h2 className="text-xl font-bold">Starsze opinie</h2>
            {older.map((item) => <article key={item.id} data-noedit className="rounded-xl bg-black/30 p-3 text-sm"><strong>{item.nick}</strong><p className="mt-1 whitespace-pre-wrap">{item.body}</p></article>)}
          </section>
        )}
        <div className="flex flex-wrap gap-3"><Link className="tm-ghost" href="/update-1/creators">Oceń Trap Creators</Link><Link className="tm-ghost" href="/update-1">Oceń trapy</Link></div>
      </div>
    </main>
  );
}
