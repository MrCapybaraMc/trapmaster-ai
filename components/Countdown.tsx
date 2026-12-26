"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PICKER_NOTICE, PICKER_OPENS } from "../lib/pickerOpens";
import Logo from "./Logo";
import TopBar from "./TopBar";

export default function Countdown({ serverNow }: { serverNow: number }) {
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const shift = serverNow - Date.now();
    const timer = window.setInterval(() => {
      const next = Date.now() + shift;
      setNow(next);
      // A second of slack, so the server agrees that it is time.
      if (next > PICKER_OPENS + 1000) { window.clearInterval(timer); window.location.reload(); }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [serverNow]);

  const left = Math.max(0, Math.floor((PICKER_OPENS - now) / 1000));
  return (
    <main className="min-h-screen px-4 py-8 text-white sm:px-8">
      <div className="mx-auto max-w-5xl">
        <TopBar active="/trapmaster-ai" />
        <section className="tm-legend tm-legend-hero px-5 py-14 text-center">
          <Logo stacked className="mx-auto h-28 sm:h-40" />
          <h1 className="mt-6 text-3xl font-black sm:text-5xl">Dobierz trap</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg">{PICKER_NOTICE}</p>
          <div className="mx-auto mt-8 grid max-w-xl grid-cols-4 gap-2 sm:gap-4" role="timer">
            {([[Math.floor(left / 86400), "dni"], [Math.floor(left / 3600) % 24, "godz."], [Math.floor(left / 60) % 60, "min"], [left % 60, "sek"]] as [number, string][]).map(([value, label]) => (
              <div key={label} className="tm-panel px-1 py-4"><strong data-noedit className="block text-3xl tabular-nums sm:text-5xl">{String(value).padStart(2, "0")}</strong><span className="text-sm text-white/70">{label}</span></div>
            ))}
          </div>
          <Link href="/update-1" className="tm-btn mt-8 inline-block">Przeglądaj trapy</Link>
        </section>
      </div>
    </main>
  );
}
