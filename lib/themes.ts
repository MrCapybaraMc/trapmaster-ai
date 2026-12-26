// Every site style. This file is downloaded only when somebody leaves the default
// style, switches to light mode or opens Settings.
type Hsl = { h: number; s: number };
type Pattern = "none" | "grid" | "planks" | "stripes" | "scan" | "rings" | "stars" | "dusk" | "command" | "bedrock" | "wither";
type Theme = { name: string; base: Hsl | string[]; second?: number; pattern?: Pattern; creator?: boolean; staff?: boolean; tile?: string };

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
  ad_command: { name: "Blok poleceń", base: { h: 27, s: 78 }, second: 285, pattern: "command", staff: true },
  ad_bedrock: { name: "Bedrock", base: { h: 214, s: 16 }, second: 0, pattern: "bedrock", staff: true },
  ad_wither: { name: "Wither", base: { h: 256, s: 34 }, second: 48, pattern: "wither", staff: true },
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
  command: `radial-gradient(circle at 50% 50%, ${line} 0 5px, transparent 6px) 0 0 / 64px 64px, linear-gradient(${line}, ${line}) 0 31px / 64px 2px, linear-gradient(${line}, ${line}) 31px 0 / 2px 64px`,
  bedrock: `conic-gradient(from 45deg at 30% 40%, ${line} 25%, transparent 0 50%, ${line} 0 75%, transparent 0) 0 0 / 48px 48px, conic-gradient(from 0deg at 70% 60%, transparent 25%, ${line} 0 50%, transparent 0) 0 0 / 80px 80px`,
  wither: `radial-gradient(ellipse at 50% 110%, color-mix(in srgb, var(--glow2) 85%, transparent), transparent 60%), repeating-conic-gradient(from 0deg at 50% 115%, ${line} 0 4deg, transparent 4deg 14deg)`,
};

const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];
const LIGHT = [96, 91, 83, 73, 62, 52, 43, 35, 27, 19, 10];

export function themeVars(theme: Pick<Theme, "base" | "second" | "pattern" | "tile">, mode: string) {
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
  vars["--pattern"] = (theme.tile ? `url("${theme.tile}") 0 0 / 192px, ` : "") + PATTERNS[theme.pattern ?? "none"];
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

// Finds the two strongest colours of a skin and builds a style from them. The
// player's shirt, very faint, becomes the wallpaper.
export async function skinTheme(nick: string): Promise<Pick<Theme, "base" | "second" | "pattern" | "tile">> {
  const { context, image } = await skinPixels(nick, 0, 0, 64, 32);
  const { data } = context.getImageData(0, 0, 64, 32);
  const bins = Array.from({ length: 36 }, () => ({ weight: 0, sat: 0, x: 0, y: 0 }));
  let solid = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    solid++;
    const [r, g, b] = [data[i] / 255, data[i + 1] / 255, data[i + 2] / 255];
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    if (d < 0.08) continue;
    const sat = d / (1 - Math.abs(max + min - 1) || 1);
    const hue = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
    // Skin tones are on almost every skin, so they count for less. What is on
    // the front of the face, hat and shirt is what people see first.
    const [x, y] = [(i / 4) % 64, Math.floor(i / 256)];
    const front = (y >= 8 && y < 16 && ((x >= 8 && x < 16) || (x >= 40 && x < 48))) || (y >= 20 && x >= 20 && x < 28);
    const weight = d * (hue > 10 && hue < 42 && sat < 0.65 ? 0.3 : 1) * (front ? 2 : 1);
    const bin = bins[Math.floor(hue / 10) % 36];
    bin.weight += weight;
    bin.sat += sat * weight;
    bin.x += Math.cos((hue * Math.PI) / 180) * weight;
    bin.y += Math.sin((hue * Math.PI) / 180) * weight;
  }
  // A colour with its two neighbours counts as one, so shading does not split it.
  const groups = bins.map((_, i) => [bins[(i + 35) % 36], bins[i], bins[(i + 1) % 36]].reduce((sum, bin) => ({ weight: sum.weight + bin.weight, sat: sum.sat + bin.sat, x: sum.x + bin.x, y: sum.y + bin.y }), { weight: 0, sat: 0, x: 0, y: 0 }))
    .map((group) => ({ weight: group.weight, sat: group.sat / (group.weight || 1), hue: Math.round((Math.atan2(group.y, group.x) * 180) / Math.PI + 360) % 360 })).sort((a, b) => b.weight - a.weight);

  const shirt = document.createElement("canvas");
  shirt.width = 16; shirt.height = 24;
  const pen = shirt.getContext("2d")!;
  pen.globalAlpha = 0.07;
  pen.drawImage(image, 20, 20, 8, 12, 0, 0, 8, 12);
  pen.drawImage(image, 20, 20, 8, 12, 8, 12, 8, 12);
  // Enlarged here, because backgrounds are smoothed when they are stretched.
  const big = document.createElement("canvas");
  big.width = 192; big.height = 288;
  const wide = big.getContext("2d")!;
  wide.imageSmoothingEnabled = false;
  wide.drawImage(shirt, 0, 0, 192, 288);
  const tile = big.toDataURL();

  const [first] = groups;
  if (first.weight < solid * 0.01) return { base: { h: 240, s: 5 }, pattern: "dusk", tile };
  const other = groups.find((group) => { const gap = Math.abs(group.hue - first.hue); return group.weight > first.weight * 0.12 && Math.min(gap, 360 - gap) > 35; });
  return { base: { h: first.hue, s: Math.round(Math.min(90, Math.max(30, first.sat * 100))) }, second: other?.hue, pattern: "dusk", tile };
}

// Cursors ---------------------------------------------------------------------
const INK: Record<string, string> = {
  k: "#17110f", w: "#ffffff", D: "#7cf0e4", d: "#2bbfb3", T: "#27a79d", t: "#0f5f59", b: "#5d3d20", B: "#96693a", h: "#c08d52",
  r: "#e0301c", R: "#ff8a5c", y: "#ffe08a", g: "#ffd34d", G: "#b97c10", e: "#0e4a45", E: "#1f8f83", l: "#b9f7e6",
  S: "#c4a48c", s: "#93705a", n: "#5f4537", c: "#dcdce4", m: "#85858f",
};
// Drawn on 16×16 like items in the game. The top left corner is what clicks.
const SWORD = ["kkk", "kwDk", "kDwDk", ".kDwDk", "..kDwdk", "...kDwdk", "....kDwdk", ".....kDwdk...kk", "......kDwdk.kTk", ".......kDwdkTtk", "........kDdTtk", ".........kTtk", "........kTtkBk", ".......kTtk.kBk", ".......kkk...kbk", "..............kk"];
const DRAWINGS: Record<string, { rows: string[]; ink?: Record<string, string> }> = {
  sword: { rows: SWORD },
  pickaxe: { rows: ["kkkkkkkk", "kDwwwwDdk", "kwDDDDdddk", "kwDkkkkkddk", "kwDkBbk.kdk", "kwDkhBbk.k", "kDdkkhBbk", "kddk.khBbk", ".kddk.khBbk", "..kdk..khBbk", "...kk...khBbk", ".........khBbk", "..........khBbk", "...........khBbk", "............kbbk", ".............kk"] },
  arrow: { rows: ["kkkk", "kwccmk", "kcccmk", "kccmkk", "kmmkbk", ".kkbhBk", "...kbhBk", "....kbhBk", ".....kbhBk", "......kbhBk", ".......kbhBk.kk", "........kbhBkwk", ".........kbwwck", "..........kwcwck", "..........kkccwk", "............kkkk"] },
  rod: { rows: ["kkk", "khbk", "kbhbk", "kkbhbk", "kwkbhbk", ".kwkbhbk", ".kwkkbhbk", "..kwkkbhbk", "..kwk.kbhbk", "..kwk..kbhbk", "..kwk...kbhBk", ".kcwk....kbhBk", ".krrk.....kbhBk", ".kwwk......kbBnk", "..kk........knnk", ".............kk"] },
  dripstone: { rows: ["kkk", "kSSk", "kSssk", ".kSssk", ".kSSssk", "..kSSsskk", "..kkSSssnk", "...kSSSssnk", "....kSSsssnk", "....kkSSssnnk", ".....kSSSsssnk", "......kSSSssnnk", "......kkSSsssnnk", ".......kSSSssnnk", "........kkSSnnkk", "..........kkkk"] },
  pearl: { rows: ["kkk", "kwwk", "kwwkkkkkk", ".kkkEEEEekk", "..kElwEEEeek", "..kllEEEEEeek", ".kElEEEEEEEeek", ".kEEEEeeeEEeek", ".kEEEeekkeEeek", ".kEEEekkkkeeek", ".kEEEeekkeeeek", ".keEEEeeeeeeek", "..keEEEeeeeek", "..kkeeeeeeekk", "....kkeeekk", "......kkk"] },
  torch: { rows: ["kkkk", "kRyRk", "kywyrk", "kRyRrrk", ".krrrRBk", "..krrhBbk", "...kkhBBbk", ".....khBBbk", "......khBBbk", ".......khBBbk", "........khBBbk", ".........khBBbk", "..........khBBbk", "...........khBbk", "............kbbk", ".............kk"] },
  tc_gold: { rows: SWORD, ink: { D: "#ffd34d", d: "#d99a1e", T: "#e8442e", t: "#7d1a10", w: "#fff6cf" } },
  tc_netherite: { rows: SWORD, ink: { D: "#6b6064", d: "#443b3e", T: "#a2742e", t: "#4b3413", w: "#a99ca2" } },
  tc_crown: { rows: ["kkk", "kwwkk", "kwwwwkk", "kkwwwwwk", ".kwwwwk", ".kwwkwwk", "..kwkkwwk", "..kkk.kk..kk...k", ".....kgk.kggk.kg", ".....kggkgwwgkgg", ".....kgwggggggwg", ".....kgrggrrggrg", ".....kGGGGGGGGGG", ".....kkkkkkkkkkk"] },
  ad_sword: { rows: SWORD, ink: { D: "#c79bff", d: "#8a4df0", T: "#ffb12e", t: "#8a4d08", w: "#f6ecff" } },
};
// Last field: who may use it ("" is everybody).
export const CURSORS: [string, string, "" | "creator" | "staff"][] = [
  ["sword", "Diaxowy miecz", ""], ["pickaxe", "Diaxowy kilof", ""], ["arrow", "Strzała", ""], ["rod", "Wędka", ""], ["dripstone", "Dripstone", ""], ["pearl", "Perła endu", ""], ["torch", "Pochodnia", ""],
  ["tc_gold", "Złoty miecz", "creator"], ["tc_netherite", "Miecz z netherytu", "creator"], ["tc_crown", "Korona", "creator"],
  ["ad_sword", "Zaklęty miecz", "staff"],
];

// 32 pixels is the largest size that browsers show right up to the screen edge.
const canvas32 = () => { const canvas = document.createElement("canvas"); canvas.width = canvas.height = 32; const pen = canvas.getContext("2d")!; pen.imageSmoothingEnabled = false; return { canvas, pen }; };

// "hot" is the version over buttons and links: the same picture with a bright rim.
export function cursorImage(key: string, hot = false) {
  const drawing = DRAWINGS[key];
  if (!drawing) return "";
  const { canvas, pen } = canvas32();
  drawing.rows.forEach((row, y) => [...row].forEach((cell, x) => {
    const color = cell === "k" && hot ? "#ffd34d" : drawing.ink?.[cell] ?? INK[cell];
    if (color) { pen.fillStyle = color; pen.fillRect(x * 2, y * 2, 2, 2); }
  }));
  return canvas.toDataURL();
}

// An arrow in the main colour of the skin, with the player's head hanging on it.
export async function headCursor(nick: string, hot = false) {
  const [{ image }, theme] = await Promise.all([skinPixels(nick, 8, 8, 8, 8), skinTheme(nick)]);
  const { canvas, pen } = canvas32();
  const { h, s } = theme.base as Hsl;
  const rim = hot ? "#ffd34d" : "#17110f";
  ["kkk", "kwwkk", "kwaaakk", "kkaaaaakk", ".kaaaak", ".kaaaaak", "..kakaaak", "..kak.kaak", "..kk...kk"].forEach((row, y) => [...row].forEach((cell, x) => {
    if (cell === ".") return;
    pen.fillStyle = cell === "k" ? rim : cell === "w" ? "#ffffff" : `hsl(${h} ${s}% 58%)`;
    pen.fillRect(x * 2, y * 2, 2, 2);
  }));
  pen.fillStyle = rim;
  pen.fillRect(12, 12, 20, 20);
  pen.drawImage(image, 8, 8, 8, 8, 14, 14, 16, 16);
  pen.drawImage(image, 40, 8, 8, 8, 14, 14, 16, 16);
  return canvas.toDataURL();
}
