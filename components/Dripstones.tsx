// Decorative dripstone clusters in the four corners.
const SPIKES = "M0 0H240V14L222 70L204 18L188 40L170 150L150 22L132 58L120 26L96 205L72 30L58 96L44 24L26 130L12 20L0 60Z";

export default function Dripstones() {
  return (
    <div className="dripstones" aria-hidden="true">
      {["tl", "tr", "bl", "br"].map((corner) => (
        <svg key={corner} className={`dripstone dripstone-${corner}`} viewBox="0 0 240 210">
          <defs>
            <linearGradient id={`stone-${corner}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#2a1111" />
              <stop offset="0.65" stopColor="#6b1d1d" />
              <stop offset="1" stopColor="#ef4444" />
            </linearGradient>
          </defs>
          <path d={SPIKES} fill={`url(#stone-${corner})`} stroke="#120505" strokeWidth="3" />
        </svg>
      ))}
    </div>
  );
}
