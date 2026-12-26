// The TrapMasters sign: a steel trap about to close on a redstone T.
// app/icon.svg is the same drawing with fixed colours.
const R = 27;
const point = (angle: number, radius: number) => {
  const a = (angle * Math.PI) / 180;
  return `${(32 + Math.cos(a) * radius).toFixed(2)} ${(32 + Math.sin(a) * radius).toFixed(2)}`;
};

// One jaw: a thick bow, then its teeth on the way back along the inner edge.
const LONG = [7, 10, 9, 6, 9, 10, 7];
export const JAW = `M${point(188, R)} A${R} ${R} 0 0 1 ${point(352, R)} L${point(352, R - 5)} ${LONG.map((long, i) => {
  const middle = 337 - i * (134 / 6);
  return `L${point(middle + 8, R - 5)} L${point(middle, R - 5 - long)} L${point(middle - 8, R - 5)}`;
}).join(" ")} L${point(188, R - 5)} Z`;
export const LETTER = "M21 23h22v7h-7v16h-8V30h-7z";

export default function Logo({ className = "h-10 w-10" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={`tm-logo inline-block shrink-0 align-middle ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id="tm-steel" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="30"><stop offset="0" stopColor="#ffffff" /><stop offset=".45" stopColor="#b4b7c4" /><stop offset="1" stopColor="#626674" /></linearGradient>
        <linearGradient id="tm-red" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ff9a80" /><stop offset=".3" stopColor="#ff3b26" /><stop offset="1" stopColor="#a81408" /></linearGradient>
        <radialGradient id="tm-pit"><stop offset="0" stopColor="#7d1a10" /><stop offset="1" stopColor="#120607" /></radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill="#120607" />
      <circle cx="32" cy="32" r="24" fill="url(#tm-pit)" />
      <g className="tm-jaw-top"><path d={JAW} fill="url(#tm-steel)" stroke="#1d1e25" strokeLinejoin="round" /></g>
      <g className="tm-jaw-bottom"><path d={JAW} transform="rotate(180 32 32)" fill="url(#tm-steel)" stroke="#1d1e25" strokeLinejoin="round" /></g>
      {[5, 59].map((x) => <g key={x}><circle cx={x} cy="32" r="4.4" fill="#41434e" stroke="#1d1e25" /><circle cx={x - 0.8} cy="31" r="1.6" fill="#e6e7ee" /></g>)}
      <path d={LETTER} fill="url(#tm-red)" stroke="#120607" strokeWidth="3.5" paintOrder="stroke" strokeLinejoin="round" />
      <path d="M22 24h20v1.5H22z" fill="#fff" opacity=".6" />
    </svg>
  );
}
