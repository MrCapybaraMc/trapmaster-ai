/* eslint-disable @next/next/no-img-element */
// The TRAP MASTERS sign: a dripstone for the A and a sticky piston for the T.
// The pictures come from scripts/logo.mjs.
export default function Logo({ stacked = false, className = "h-8 sm:h-9" }: { stacked?: boolean; className?: string }) {
  return <img src={stacked ? "/logo-stacked.svg" : "/logo.svg"} alt="TRAPMASTERS" data-noedit className={`tm-logo inline-block w-auto max-w-full shrink-0 align-middle ${className}`} />;
}
