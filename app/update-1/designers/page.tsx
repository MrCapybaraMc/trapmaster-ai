"use client";

import { useEffect, useState } from "react";
import TopBar from "@/components/TopBar";
import TrapDesigners from "@/components/TrapDesigners";
import { createClient } from "@/lib/supabase/client";

export default function DesignersPage() {
  const [db] = useState(() => (typeof window === "undefined" ? null as unknown as ReturnType<typeof createClient> : createClient()));
  const [manager, setManager] = useState(false);
  useEffect(() => {
    void (async () => {
      const { data } = await db.auth.getUser();
      if (!data.user) return;
      const { data: allowed } = await db.rpc("tm_has_role", { p_roles: ["headadmin", "owner"] });
      setManager(allowed === true);
    })();
  }, [db]);

  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-6xl">
        <TopBar active="/update-1/designers" />
        <TrapDesigners db={db} manager={manager} />
      </div>
    </main>
  );
}
