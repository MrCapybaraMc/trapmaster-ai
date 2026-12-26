import { Pixels } from "./LampLever";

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

// A corner web: threads from the corner and sagging rings between them.
const WEB = (() => {
  const dots = new Set<string>();
  const put = (x: number, y: number) => { if (x >= 0 && y >= 0) dots.add(`M${Math.round(x)} ${Math.round(y)}h1v1h-1z`); };
  const spokes = [0, 20, 43, 67, 90].map((a) => (a * Math.PI) / 180);
  spokes.forEach((a, i) => { for (let r = 0; r < [38, 33, 36, 31, 38][i]; r += 0.6) put(Math.cos(a) * r, Math.sin(a) * r); });
  [7, 13, 20, 28].forEach((r) => spokes.slice(1).forEach((to, i) => {
    const from = spokes[i];
    for (let t = 0; t <= 1; t += 0.03) { const a = from + (to - from) * t; const sag = r * (1 - 0.2 * Math.sin(t * Math.PI)); put(Math.cos(a) * sag, Math.sin(a) * sag); }
  }));
  return [...dots].join("");
})();
function Web({ flip }: { flip?: boolean }) {
  return <svg className="tm-pixel tm-web" viewBox="0 0 40 40" style={{ [flip ? "right" : "left"]: 0, transform: flip ? "scaleX(-1)" : undefined }}><path d={WEB} fill="var(--web)" /></svg>;
}

// Eight frames of a pixel flame. Its outline sways and breathes, the colour comes
// from how deep inside the flame a pixel is.
const FRAMES = 8;
const FIRE = (() => {
  const paths = ["", "", "", ""];
  for (let f = 0; f < FRAMES; f++) {
    const turn = (f / FRAMES) * Math.PI * 2;
    for (let y = 0; y < 20; y++) {
      const u = y / 20;
      const middle = 5.5 + Math.sin(turn - y * 0.42) * u * 1.9;
      const wide = 5 * (u < 0.22 ? 0.62 + u * 1.75 : ((1 - u) / 0.78) ** 0.9) + Math.sin(turn * 2 - y * 0.9) * 0.55 * (u + 0.25);
      // Above the tip there is no flame at all.
      if (wide <= 0.3) continue;
      for (let x = 0; x < 12; x++) {
        const deep = 1 - Math.abs(x - middle) / wide;
        if (deep <= 0) continue;
        const heat = deep * 0.72 + (1 - u) * 0.42;
        paths[heat > 0.88 ? 0 : heat > 0.66 ? 1 : heat > 0.44 ? 2 : 3] += `M${f * 12 + x} ${19 - y}h1v1h-1z`;
      }
    }
  }
  return paths;
})();
const HOLDER = [".aabbcc.", ".abbccd.", "iiiiiiii", "ijjjjjjl", ".abbccd.", "..bbcd..", "..abcd..", "..bbcd..", "..abdd..", "..bbcd..", "..abcd..", "iiiiiiii", "ijjjjjjl", "..bcdd..", "..bbcd..", "...cd..."];
const HOLDER_INK = { a: "#c0935a", b: "#96693a", c: "#75502b", d: "#4a311a", i: "#a3a6b2", j: "#6d707c", l: "#3c3e47" };

function Torch({ side }: { side: "left" | "right" }) {
  return (
    <div className="tm-torch" style={{ [side]: "var(--torch-gap)" }}>
      <span className="tm-halo" />
      {[0, 1, 2, 3].map((i) => <span key={i} className="tm-spark" style={{ left: `${28 + ((i * 17) % 40)}%`, animationDelay: `${i * 0.73}s`, "--drift": `${[9, -7, 5, -11][i]}px` } as React.CSSProperties} />)}
      <svg className="tm-pixel tm-fire" viewBox="0 0 12 20"><g className="tm-fire-strip">{FIRE.map((d, i) => <path key={i} d={d} fill={`var(--f${i})`} />)}</g></svg>
      <span className="tm-holder"><Pixels rows={HOLDER} ink={HOLDER_INK} /></span>
    </div>
  );
}

const LANTERN = ["....kk....", "...k..k...", "..kkkkkk..", ".kmmmmmmk.", ".kbBBBBbk.", ".kBwWWwBk.", ".kBWWWWBk.", ".kBwWWwBk.", ".kbBwwBbk.", ".kbbBBbbk.", ".kmmmmmmk.", "..kkkkkk.."];
const LANTERN_INK = { k: "#2a2d38", m: "#525768", b: "#d9731a", B: "#ffab33", w: "#ffd97a", W: "#fff7d6" };
function Lantern({ left, drop, delay }: { left: string; drop: number; delay: number }) {
  return <div className="tm-lantern" style={{ left, animationDelay: `${delay}s` }}><span className="tm-chain" style={{ height: `${drop}vh` }} /><span className="tm-halo" /><span className="block"><Pixels rows={LANTERN} ink={LANTERN_INK} /></span></div>;
}

// Hanging vines: a thin stem with leaves on alternating sides.
const VINES = (() => {
  const paths = ["", "", ""];
  [[3, 44], [9, 26], [15, 58], [22, 34], [28, 18], [34, 40], [41, 12], [47, 24]].forEach(([x, length], v) => {
    for (let y = 0; y < length; y++) {
      const bend = x + Math.round(Math.sin(y / 7 + v) * 1.2);
      paths[2] += `M${bend} ${y}h1v1h-1z`;
      if (y % 4 === v % 4 && y < length - 1) { const way = (y >> 2) % 2 ? 1 : -3; paths[0] += `M${bend + way} ${y}h3v1h-3z`; paths[1] += `M${bend + way + (way > 0 ? 0 : 1)} ${y + 1}h2v1h-2z`; }
    }
  });
  return paths;
})();
const Vines = ({ flip }: { flip?: boolean }) => <svg className="tm-pixel tm-vines" viewBox="0 0 52 60" style={{ [flip ? "right" : "left"]: 0, transform: flip ? "scaleX(-1)" : undefined }}>{VINES.map((d, i) => <path key={i} d={d} fill={["#5fa83c", "#3f7d2a", "#2c5a20"][i]} />)}</svg>;

// Small things that float over the page; each has its own place, size and pace.
function Drift({ kind, count }: { kind: string; count: number }) {
  return Array.from({ length: count }, (_, i) => <span key={i} className={kind} style={{ left: `${(i * 61.8) % 100}%`, top: kind === "tm-firefly" ? `${12 + ((i * 37) % 76)}%` : undefined, animationDelay: `${-((i * 2.7) % 13)}s`, "--pace": `${9 + ((i * 5) % 8)}s`, "--size": `${3 + (i % 3) * 1.5}px`, "--drift": `${((i * 29) % 90) - 45}px` } as React.CSSProperties} />);
}

export default function Dripstones() {
  return (
    <div className="tm-deco" aria-hidden="true">
      <div data-deco="vines"><Vines /><Vines flip /></div>
      <div data-deco="dripstones">
        <div data-drip="corners"><Corner /><Corner right /><Corner floor /><Corner right floor /></div>
        <div data-drip="ceiling" className="tm-ceiling">{[0, 1, 2, 3].map((i) => <Stone key={i} paths={CEILING} box="0 0 160 28" className="tm-ceiling-part" />)}</div>
        <div data-drip="pillars"><Pillar side="left" /><Pillar side="right" /></div>
      </div>
      <div data-deco="cobwebs"><Web /><Web flip /></div>
      <div data-deco="lanterns"><Lantern left="11%" drop={19} delay={0} /><Lantern left="89%" drop={26} delay={-2.2} /></div>
      <div data-deco="torches"><Torch side="left" /><Torch side="right" /></div>
      <div data-deco="lava">{[4, 9, 91, 96].map((left, i) => <span key={left} className="tm-drop" style={{ left: `${left}%`, animationDelay: `${i * 1.3}s` }} />)}</div>
      <div data-deco="embers"><Drift kind="tm-ember" count={18} /></div>
      <div data-deco="snow"><Drift kind="tm-snow" count={26} /></div>
      <div data-deco="petals"><Drift kind="tm-petal" count={18} /></div>
      <div data-deco="fireflies"><Drift kind="tm-firefly" count={14} /></div>
    </div>
  );
}
