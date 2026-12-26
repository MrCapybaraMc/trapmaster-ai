import type { ReactNode } from "react";
import { Suspense } from "react";
import { connection } from "next/server";
import Countdown from "../../components/Countdown";
import { pickerClock } from "../../lib/pickerOpens";
import { pageMeta } from "../../lib/site";

export const metadata = pageMeta("/trapmaster-ai");

// Until New Year the page shows a countdown. The server clock decides, so a wrong
// clock on the visitor's computer does not open it early.
async function Gate({ children }: { children: ReactNode }) {
  await connection();
  const { now, closed } = pickerClock();
  return closed ? <Countdown serverNow={now} /> : children;
}

export default function Layout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<main className="min-h-screen" />}><Gate>{children}</Gate></Suspense>;
}
