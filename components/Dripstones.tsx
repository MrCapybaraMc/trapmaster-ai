// Pixel-art decorations. Which ones show is chosen in Settings (html data attributes).
const STONE = ["#b08d74", "#93705a", "#7a5a48", "#614639", "#46322a"];

// One pointed dripstone as blocks: wide at the root, one pixel at the tip.
function spike(x: number, length: number, width: number) {
  const cells = [];
  for (let y = 0; y < length; y++) {
    const w = Math.max(1, Math.round(width * Math.pow(1 - y / length, 0.8)));
    const left = x + Math.floor((width - w) / 2);
    for (let i = 0; i < w; i++) {
      const edge = i === w - 1 ? 2 : i === 0 ? -1 : 0;
      const noise = (i * 7 + y * 13 + x) % 5 === 0 ? 1 : 0;
      const band = y % 6 === 5 ? 1 : 0;
      const shade = Math.min(4, Math.max(0, 1 + edge + noise + band));
      cells.push(<rect key={`${x}-${y}-${i}`} x={left + i} y={y} width="1.05" height="1.05" fill={STONE[shade]} />);
    }
  }
  return cells;
}

const CLUSTER: [number, number, number][] = [[0, 34, 9], [8, 18, 6], [14, 46, 10], [24, 14, 5], [29, 27, 7], [36, 11, 5], [41, 19, 6], [47, 8, 4]];

function Cluster({ flipX, flipY }: { flipX?: boolean; flipY?: boolean }) {
  return (
    <svg className="tm-cluster tm-pixel" viewBox="0 0 52 48" style={{ [flipY ? "bottom" : "top"]: 0, [flipX ? "right" : "left"]: 0, transform: `scale(${flipX ? -1 : 1}, ${flipY ? -1 : 1})` }}>
      <rect width="51" height="2" fill={STONE[3]} />
      {CLUSTER.map(([x, length, width]) => <g key={x}>{spike(x, flipY ? Math.round(length * 0.7) : length, width)}</g>)}
    </svg>
  );
}

function Web({ flip }: { flip?: boolean }) {
  const dots = [];
  for (let i = 0; i < 24; i++) {
    dots.push([i, i], [i, 0], [0, i], [i, Math.floor(i / 2)], [Math.floor(i / 2), i]);
    for (const r of [8, 15, 22]) { const y = Math.round(Math.sqrt(Math.max(0, r * r - i * i))); if (i <= r) dots.push([i, y]); }
  }
  return (
    <svg className="tm-pixel" viewBox="0 0 24 24" style={{ position: "absolute", top: 0, [flip ? "right" : "left"]: 0, width: "clamp(70px,12vw,160px)", transform: flip ? "scaleX(-1)" : undefined, opacity: 0.45 }}>
      {dots.map(([x, y], i) => <rect key={i} x={x} y={y} width="0.9" height="0.9" fill="#e8e8e8" />)}
    </svg>
  );
}

function Torch({ side }: { side: "left" | "right" }) {
  return (
    <svg className="tm-torch tm-pixel" viewBox="0 0 8 20" style={{ [side]: 6 }}>
      <g className="tm-flame"><rect x="2" y="2" width="4" height="6" fill="#ff7a18" /><rect x="3" y="0" width="2" height="3" fill="#ffb02e" /><rect x="3" y="4" width="2" height="3" fill="#fff1a8" /></g>
      <rect x="3" y="8" width="2" height="12" fill="#7a5230" /><rect x="3" y="8" width="1" height="12" fill="#9c6b3f" />
    </svg>
  );
}

export default function Dripstones() {
  return (
    <div className="tm-deco" aria-hidden="true">
      <div data-deco="dripstones"><Cluster /><Cluster flipX /><Cluster flipY /><Cluster flipX flipY /></div>
      <div data-deco="cobwebs"><Web /><Web flip /></div>
      <div data-deco="torches"><Torch side="left" /><Torch side="right" /></div>
      <div data-deco="lava">{[4, 9, 91, 96].map((left, i) => <span key={left} className="tm-drop" style={{ left: `${left}%`, animationDelay: `${i * 1.3}s` }} />)}</div>
      <div data-deco="embers">{Array.from({ length: 18 }, (_, i) => <span key={i} className="tm-ember" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 1.7) % 9}s` }} />)}</div>
    </div>
  );
}
