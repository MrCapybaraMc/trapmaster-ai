// Every site style. This file is downloaded only when somebody leaves the default
// style, switches to light mode or opens Settings.
type Hsl = { h: number; s: number };
type Pattern = "none" | "grid" | "planks" | "stripes" | "scan" | "rings" | "stars" | "dusk";
type Theme = { name: string; base: Hsl | string[]; second?: number; pattern?: Pattern; creator?: boolean };

const hex = (list: string) => list.split(" ").map((c) => "#" + c);

export const THEMES: Record<string, Theme> = {
  red: { name: "Czarno-czerwony", base: hex("fef2f2 fee2e2 fecaca fca5a5 f87171 ef4444 c81e1e a31616 7f1d1d 5c1212 2b0707") },
  green: { name: "Czarno-zielony", base: { h: 142, s: 70 } },
  purple: { name: "Czarno-fioletowy", base: { h: 271, s: 85 } },
  blue: { name: "Czarno-niebieski", base: { h: 217, s: 88 } },
  gold: { name: "Czarno-złoty", base: { h: 40, s: 92 } },
  pink: { name: "Czarno-różowy", base: { h: 330, s: 80 } },
  mono: { name: "Czarno-biały", base: { h: 240, s: 4 } },
  obsidian: { name: "Obsydian", base: { h: 262, s: 38 }, second: 285, pattern: "stripes" },
  nether: { name: "Nether", base: { h: 6, s: 75 }, second: 24, pattern: "planks" },
  crimson: { name: "Szkarłatny las", base: { h: 348, s: 72 }, second: 320, pattern: "rings" },
  warped: { name: "Wypaczony las", base: { h: 174, s: 68 }, second: 340, pattern: "rings" },
  end: { name: "End", base: { h: 58, s: 42 }, second: 280, pattern: "stars" },
  chorus: { name: "Chorus", base: { h: 295, s: 45 }, second: 260, pattern: "stars" },
  deepslate: { name: "Łupek", base: { h: 215, s: 12 }, pattern: "planks" },
  sculk: { name: "Sculk", base: { h: 188, s: 85 }, second: 215, pattern: "stars" },
  redstone: { name: "Redstone", base: { h: 0, s: 95 }, pattern: "grid" },
  lapis: { name: "Lapis", base: { h: 226, s: 78 }, pattern: "grid" },
  emerald: { name: "Szmaragd", base: { h: 150, s: 80 }, second: 165, pattern: "stripes" },
  amethyst: { name: "Ametyst", base: { h: 268, s: 60 }, second: 300, pattern: "stripes" },
  copper: { name: "Miedź", base: { h: 18, s: 58 }, second: 165, pattern: "scan" },
  honey: { name: "Miód", base: { h: 36, s: 90 }, second: 28, pattern: "rings" },
  ocean: { name: "Ocean", base: { h: 199, s: 80 }, second: 185, pattern: "rings" },
  ice: { name: "Lód", base: { h: 204, s: 55 }, second: 190, pattern: "stripes" },
  cherry: { name: "Wiśniowy gaj", base: { h: 340, s: 75 }, second: 100, pattern: "dusk" },
  mangrove: { name: "Namorzyny", base: { h: 9, s: 48 }, second: 95, pattern: "planks" },
  sandstone: { name: "Piaskowiec", base: { h: 43, s: 48 }, second: 25, pattern: "planks" },
  sunset: { name: "Zachód słońca", base: { h: 22, s: 90 }, second: 325, pattern: "dusk" },
  toxic: { name: "Trucizna", base: { h: 84, s: 80 }, second: 140, pattern: "scan" },
  soul: { name: "Ogień dusz", base: { h: 184, s: 72 }, second: 28, pattern: "dusk" },
  tc_legend: { name: "Legenda", base: { h: 32, s: 95 }, second: 0, pattern: "dusk", creator: true },
  tc_netherite: { name: "Netherite Elite", base: { h: 340, s: 14 }, second: 25, pattern: "stripes", creator: true },
  tc_void: { name: "Pustka", base: { h: 252, s: 90 }, second: 315, pattern: "stars", creator: true },
  tc_circuit: { name: "Obwód redstone", base: { h: 354, s: 90 }, second: 45, pattern: "grid", creator: true },
  tc_beacon: { name: "Beacon", base: { h: 178, s: 85 }, second: 235, pattern: "rings", creator: true },
  tc_dragon: { name: "Smok Endu", base: { h: 288, s: 88 }, second: 262, pattern: "stars", creator: true },
};

const line = "color-mix(in srgb, var(--c500) 9%, transparent)";
const PATTERNS: Record<Pattern, string> = {
  none: "linear-gradient(transparent, transparent)",
  grid: `repeating-linear-gradient(0deg, ${line} 0 2px, transparent 2px 40px), repeating-linear-gradient(90deg, ${line} 0 2px, transparent 2px 40px)`,
  planks: `repeating-linear-gradient(0deg, ${line} 0 3px, transparent 3px 32px)`,
  stripes: `repeating-linear-gradient(125deg, ${line} 0 14px, transparent 14px 56px)`,
  scan: `repeating-linear-gradient(0deg, ${line} 0 1px, transparent 1px 4px)`,
  rings: `repeating-radial-gradient(circle at 50% 115%, ${line} 0 3px, transparent 3px 52px)`,
  stars: [[12, 18], [28, 64], [41, 31], [57, 79], [66, 12], [79, 46], [91, 72], [8, 88], [50, 50], [35, 8]].map(([x, y], i) => `radial-gradient(circle at ${x}% ${y}%, var(--c${i % 2 ? 300 : 400}) 0 ${1 + (i % 3)}px, transparent ${2 + (i % 3)}px)`).join(", "),
  dusk: "linear-gradient(0deg, color-mix(in srgb, var(--glow2) 60%, transparent), transparent 45%)",
};

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHT = [96, 91, 83, 73, 62, 52, 43, 35, 27, 19, 10];

export function themeVars(theme: Pick<Theme, "base" | "second" | "pattern">, mode: string) {
  const { base } = theme;
  const red = Array.isArray(base);
  const h = red ? 0 : base.h;
  const s = red ? 72 : base.s;
  const h2 = theme.second ?? h;
  const colors = red ? base : LIGHT.map((l) => `hsl(${h} ${s}% ${l}%)`);
  const light = mode === "light";
  const vars: Record<string, string> = {};
  // Light mode turns the whole scale around: pale tints behind, dark shades for text.
  STEPS.forEach((step, i) => { vars[`--c${step}`] = colors[light ? 10 - i : i]; });
  vars["--background"] = light ? `hsl(${h} ${s * 0.45}% 93%)` : `hsl(${h} ${s * 0.5}% 3%)`;
  vars["--glow"] = light ? `hsl(${h2} ${s * 0.6}% 85%)` : `hsl(${h2} ${s * 0.7}% 11%)`;
  vars["--glow2"] = light ? `hsl(${h2} ${s * 0.7}% 78%)` : `hsl(${h2} ${s * 0.8}% 17%)`;
  vars["--panel"] = light ? `hsl(${h} ${s * 0.3}% 98%)` : `hsl(${h} ${s * 0.5}% 6%)`;
  vars["--pattern"] = PATTERNS[theme.pattern ?? "none"];
  return vars;
}

async function skinPixels(nick: string, x: number, y: number, w: number, h: number, size = w) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = `https://mc-heads.net/skin/${encodeURIComponent(nick)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = Math.round((size * h) / w);
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingEnabled = false;
  context.drawImage(image, x, y, w, h, 0, 0, canvas.width, canvas.height);
  return { canvas, context, image };
}

// Finds the two strongest colours of a skin and builds a style from them.
export async function skinTheme(nick: string): Promise<Pick<Theme, "base" | "second" | "pattern">> {
  const { context } = await skinPixels(nick, 0, 0, 64, 32);
  const { data } = context.getImageData(0, 0, 64, 32);
  const bins = Array.from({ length: 24 }, () => ({ weight: 0, sat: 0, count: 0 }));
  let solid = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    solid++;
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d < 0.08) continue;
    const l = (max + min) / 2;
    const sat = d / (1 - Math.abs(2 * l - 1) || 1);
    const hue = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
    const bin = bins[Math.floor(hue / 15) % 24];
    // Skin tones are on almost every skin, so they count for less.
    bin.weight += d * (hue > 10 && hue < 42 && sat < 0.65 ? 0.35 : 1);
    bin.sat += sat;
    bin.count++;
  }
  const order = bins.map((bin, i) => ({ ...bin, hue: i * 15 + 7 })).sort((a, b) => b.weight - a.weight);
  const [first] = order;
  if (first.weight < solid * 0.01) return { base: { h: 240, s: 5 }, pattern: "stripes" };
  const other = order.find((bin) => bin.weight > first.weight * 0.15 && Math.min(Math.abs(bin.hue - first.hue), 360 - Math.abs(bin.hue - first.hue)) > 40);
  return { base: { h: first.hue, s: Math.round(Math.min(92, Math.max(35, (first.sat / first.count) * 100))) }, second: other?.hue, pattern: "dusk" };
}

// Cursors ---------------------------------------------------------------------
const INK: Record<string, string> = {
  k: "#14100e", w: "#ffffff", d: "#2ad4c4", D: "#8ff5ea", t: "#127a72", b: "#6b4726", B: "#94683a", r: "#ff2b1c", R: "#ff9a86",
  g: "#ffd34d", G: "#c98a12", e: "#0f5a50", E: "#2ba58f", l: "#b9f7e6", s: "#8d6e5c", S: "#b6947e", n: "#4f3a30", c: "#d9d9d9", v: "#3f8f3c", V: "#7bd46f",
};
// The top left corner of every drawing is the point that clicks.
const DRAWINGS: Record<string, string[]> = {
  sword: ["kkk.........", "kDdk........", "kdDdk.......", ".kdDdk......", "..kdDdk.....", "...kdDdk.k..", "....kdDdkdk.", ".....kdktk..", "......ktkk..", ".....kdkkbk.", "......k..kbk", "..........kk"],
  pickaxe: ["kkkkkk......", "kDdddtk.....", "kdkkkBtk....", "kdk.kbBk....", "kdkkbBk.....", "ktkbBk......", ".kbkkk......", "...kbBk.....", "....kbBk....", ".....kbBk...", "......kbk...", ".......kk..."],
  dripstone: ["kk..........", "kSk.........", "kSsk........", ".kSsk.......", ".kSssk......", "..kSssk.....", "..kSSssk....", "...kSssnk...", "...kSSssnk..", "....kSsssnk.", "....kSSssnnk", ".....kkkkkkk"],
  pearl: ["k...........", "kk.kkkk.....", "kwkeEEekk...", ".kElwEEeek..", ".kEllEEeek..", "kEEEEeeeEk..", "kEEeekkeEk..", "kEeekkkeek..", ".keeekkeek..", ".kEEeeeEEk..", "..kkEEEkk...", "....kkk....."],
  torch: ["kkk.........", "kRrk........", "krRrk.......", ".krrBk......", "..kBbBk.....", "...kbBbk....", "....kbBbk...", ".....kbBbk..", "......kbBbk.", ".......kbBk.", "........kkk.", "............"],
  tc_gold: ["kkk.........", "kwgk........", "kgwgk.......", ".kgwgk......", "..kgwgk.....", "...kgwgk.k..", "....kgwgkrk.", ".....kgkGk..", "......kGkk..", ".....krkkGk.", "......k..kGk", "..........kk"],
  tc_web: ["kk..........", "kwkk..k..k..", "kwwckk.kk...", ".kcwcwck....", ".kkwcckwck..", "..kcwwcwkck.", "..k.kcwwcck.", ".k..kwcwwwk.", ".....kckwck.", "......kkcck.", ".........kk.", "............"],
};
export const CURSORS: [string, string, boolean][] = [
  ["sword", "Diaxowy miecz", false], ["pickaxe", "Diaxowy kilof", false], ["dripstone", "Dripstone", false], ["pearl", "Perła endu", false], ["torch", "Pochodnia redstone", false],
  ["tc_gold", "Złoty miecz", true], ["tc_web", "Pajęcza łapa", true],
];

export function cursorImage(key: string) {
  const rows = DRAWINGS[key];
  if (!rows) return "";
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 36;
  const context = canvas.getContext("2d")!;
  rows.forEach((row, y) => [...row].forEach((cell, x) => { if (INK[cell]) { context.fillStyle = INK[cell]; context.fillRect(x * 3, y * 3, 3, 3); } }));
  return canvas.toDataURL();
}

// An arrow tip with the head from the player's skin hanging on it.
export async function headCursor(nick: string) {
  const { image } = await skinPixels(nick, 8, 8, 8, 8);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 40;
  const context = canvas.getContext("2d")!;
  context.imageSmoothingEnabled = false;
  context.fillStyle = "#14100e";
  context.beginPath(); context.moveTo(0, 0); context.lineTo(20, 6); context.lineTo(6, 20); context.fill();
  context.fillStyle = "#ffffff";
  context.beginPath(); context.moveTo(3, 3); context.lineTo(15, 7); context.lineTo(7, 15); context.fill();
  context.fillStyle = "#14100e";
  context.fillRect(10, 10, 28, 28);
  context.drawImage(image, 8, 8, 8, 8, 12, 12, 24, 24);
  context.drawImage(image, 40, 8, 8, 8, 12, 12, 24, 24);
  return canvas.toDataURL();
}
