// Pixel-art decorations. Which ones show, their kind and place is chosen in
// Settings (html data attributes). The stone colours come from --d0 … --d4.

// Minecraft builds dripstone from base, middle, frustum and tip pieces. Every
// piece here is one step narrower and starts exactly where the previous ends.
const PIECES = [[0, 1], [0.3, 0.78], [0.58, 0.52], [0.82, 0.24]] as const;

type Cell = [x: number, y: number, shade: number];

function stone(width: number, spikes: [number, number, number][]): string[] {
  const cells = new Map<number, Cell>();
  const put = (x: number, y: number, shade: number) => {
    if (x < 0 || x >= width) return;
    const key = y * 1000 + x;
    const old = cells.get(key);
    // Where two spikes meet the lighter one is in front, so they melt together.
    if (!old || shade < old[2]) cells.set(key, [x, y, shade]);
  };
  // The ceiling every spike grows from.
  for (let x = 0; x < width; x++) {
    const depth = 3 + ((x * 5) % 7 < 3 ? 1 : 0) + ((x * 3) % 11 < 2 ? 1 : 0);
    for (let y = 0; y < depth; y++) put(x, y, y === depth - 1 ? 4 : 3 - ((x + y * 3) % 5 === 0 ? 1 : 0));
  }
  for (const [center, length, wide] of spikes) {
    for (let y = 0; y < length; y++) {
      const at = y / length;
      const piece = PIECES.findLast(([start]) => at >= start)!;
      const start = Math.ceil(piece[0] * length);
      // A collar on the first rows of each piece shows the joint.
      const collar = start > 0 && y - start < 2 ? 1 : 0;
      const half = Math.max(0, Math.round((wide / 2) * piece[1]) - (y - start > length * 0.12 ? 1 : 0) + collar);
      for (let i = -half; i <= half; i++) {
        const side = half ? i / half : 0;
        let shade = side < -0.55 ? 0 : side < 0 ? 1 : side < 0.55 ? 2 : 3;
        if ((i * 7 + y * 5 + center) % 9 === 0) shade++;
        if (collar && y === start + 1) shade++;
        put(center + i, y, Math.min(4, shade));
      }
    }
  }
  const paths = ["", "", "", "", ""];
  const all = [...cells.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  // Neighbouring pixels of one shade become a single run, which keeps the page light.
  for (let i = 0; i < all.length;) {
    const [x, y, shade] = all[i];
    let run = 1;
    while (i + run < all.length && all[i + run][1] === y && all[i + run][0] === x + run && all[i + run][2] === shade) run++;
    paths[shade] += `M${x} ${y}h${run}v1h-${run}z`;
    i += run;
  }
  return paths;
}

const CORNER = stone(56, [[4, 40, 11], [12, 22, 8], [20, 50, 13], [28, 16, 7], [34, 30, 9], [42, 13, 6], [48, 20, 7]]);
const FLOOR = stone(56, [[5, 26, 13], [14, 14, 9], [22, 34, 13], [31, 11, 8], [38, 19, 9], [48, 9, 7]]);
const CEILING = stone(160, [[6, 20, 9], [15, 11, 7], [25, 26, 11], [36, 9, 6], [46, 17, 9], [58, 23, 10], [68, 8, 6], [79, 15, 8], [91, 27, 11], [102, 12, 7], [113, 19, 9], [125, 10, 7], [136, 24, 10], [147, 14, 8], [155, 21, 8]]);
// The wide foot of a pillar; it narrows to the 10 pixel shaft in the middle.
const PILLAR = stone(20, [[10, 12, 19]]).map((path, shade) => path + [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14].map((x) => (Math.min(4, Math.floor((x - 4) / 2.75)) === shade ? `M${x} 5h1v25h-1z` : "")).join(""));

function Stone({ paths, box, className, style }: { paths: string[]; box: string; className: string; style?: React.CSSProperties }) {
  return (
    <svg className={`tm-pixel ${className}`} viewBox={box} style={style}>
      {paths.map((d, shade) => <path key={shade} d={d} fill={`var(--d${shade})`} />)}
    </svg>
  );
}

function Corner({ right, floor }: { right?: boolean; floor?: boolean }) {
  return <Stone paths={floor ? FLOOR : CORNER} box="0 0 56 50" className="tm-cluster" style={{ [floor ? "bottom" : "top"]: 0, [right ? "right" : "left"]: 0, transform: `scale(${right ? -1 : 1}, ${floor ? -1 : 1})` }} />;
}

function Pillar({ side }: { side: "left" | "right" }) {
  return (
    <div className="tm-pillar" style={{ [side]: 0 }}>
      <Stone paths={PILLAR} box="0 0 20 30" className="block w-full" />
      <div className="tm-shaft" />
      <Stone paths={PILLAR} box="0 0 20 30" className="block w-full -scale-y-100" />
    </div>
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
      <path d={dots.map(([x, y]) => `M${x} ${y}h.9v.9h-.9z`).join("")} fill="var(--web)" />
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
      <div data-deco="dripstones">
        <div data-drip="corners"><Corner /><Corner right /><Corner floor /><Corner right floor /></div>
        <div data-drip="ceiling" className="tm-ceiling">{[0, 1, 2, 3].map((i) => <Stone key={i} paths={CEILING} box="0 0 160 28" className="tm-ceiling-part" />)}</div>
        <div data-drip="pillars"><Pillar side="left" /><Pillar side="right" /></div>
      </div>
      <div data-deco="cobwebs"><Web /><Web flip /></div>
      <div data-deco="torches"><Torch side="left" /><Torch side="right" /></div>
      <div data-deco="lava">{[4, 9, 91, 96].map((left, i) => <span key={left} className="tm-drop" style={{ left: `${left}%`, animationDelay: `${i * 1.3}s` }} />)}</div>
      <div data-deco="embers">{Array.from({ length: 18 }, (_, i) => <span key={i} className="tm-ember" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i * 1.7) % 9}s` }} />)}</div>
    </div>
  );
}
