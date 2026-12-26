import * as THREE from "three";

// Block and armour textures, painted pixel by pixel in the style of the game:
// 16×16, a few fixed colours per block, no smoothing. Nothing is copied from it.
type Paint = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function pixelCanvas(w: number, h: number, paint: Paint) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext("2d", { willReadFrequently: true })!, w, h);
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  // Blocks far away would flicker without smaller copies of the picture.
  if (w === 16 && h === 16) { texture.minFilter = THREE.NearestMipmapLinearFilter; texture.generateMipmaps = true; texture.anisotropy = 4; }
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const hash = (x: number, y: number, seed: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const dot = (c: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) => { c.fillStyle = color; c.fillRect(x, y, w, h); };

// Every pixel gets one of the colours. Neighbours lean the same way, so the
// result has soft clumps instead of plain noise; the middle colours are common.
const speckle = (colors: string[], seed: number): Paint => (c, w, h) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dot(c, x, y, colors[Math.floor((hash(x, y, seed) * 0.62 + hash(x >> 1, y >> 1, seed + 40) * 0.38) * colors.length)]);
};
// Short sideways strokes, like stone.
const strokes = (colors: string[], seed: number, longest: number): Paint => (c, w, h) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w;) {
    const length = 1 + Math.floor(hash(x, y, seed + 9) * longest);
    dot(c, x, y, colors[Math.floor(hash(x, y, seed) * colors.length)], Math.min(length, w - x));
    x += length;
  }
};
const tinted = (paint: Paint, tint: string): Paint => (c, w, h) => {
  paint(c, w, h);
  c.globalCompositeOperation = "multiply";
  dot(c, 0, 0, tint, w, h);
  c.globalCompositeOperation = "source-over";
};

const GREYS = ["#ececec", "#e0e0e0", "#d8d8d8", "#d8d8d8", "#cecece", "#c2c2c2"];
const DIRT = ["#5f422c", "#6d4c33", "#79553a", "#866043", "#866043", "#966c4a", "#a87a54", "#77706a"];
const STONE = ["#7f7f7f", "#7f7f7f", "#747474", "#8f8f8f", "#686868"];

const cobble: Paint = (c) => {
  const seeds = [[2, 2], [7, 1], [12, 3], [4, 7], [9, 6], [14, 8], [1, 11], [6, 12], [11, 11], [15, 14], [3, 15]];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    // Distances wrap round, so neighbouring blocks join up.
    const near = seeds.map(([sx, sy], i) => { const dx = Math.min(Math.abs(x - sx), 16 - Math.abs(x - sx)), dy = Math.min(Math.abs(y - sy), 16 - Math.abs(y - sy)); return [dx * dx + dy * dy * 1.4, i, x - sx + (y - sy)]; }).sort((a, b) => a[0] - b[0]);
    const gap = Math.sqrt(near[1][0]) - Math.sqrt(near[0][0]);
    dot(c, x, y, gap < 0.75 ? "#525252" : near[0][2] < -1 ? "#a6a6a6" : near[0][2] > 2 ? "#6b6b6b" : ["#888888", "#7c7c7c", "#949494"][near[0][1] % 3]);
  }
};
const planks: Paint = (c) => {
  strokes(["#ffffff", "#f0f0f0", "#dedede", "#e8e8e8"], 4, 6)(c, 16, 16);
  [3, 7, 11, 15].forEach((y, i) => { dot(c, 0, y, "#8d8d8d", 16); dot(c, [5, 13, 2, 10][i], y - 3, "#a2a2a2", 1, 3); });
};
const bark: Paint = (c) => {
  for (let x = 0; x < 16; x++) for (let y = 0; y < 16;) {
    const length = 2 + Math.floor(hash(x, y, 21) * 5);
    dot(c, x, y, ["#ffffff", "#d8d8d8", "#b0b0b0", "#888888"][Math.floor(hash(x, y, 22) * 4)], 1, length);
    y += length;
  }
};
const rings: Paint = (c) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const r = Math.max(Math.abs(x - 7.5), Math.abs(y - 7.5));
    dot(c, x, y, r > 7 ? "#6b5a3f" : Math.floor(r) % 2 ? "#b8945f" : "#9c794a");
  }
};
const bricks: Paint = (c) => {
  strokes(["#7d7d7d", "#777777", "#858585"], 6, 5)(c, 16, 16);
  [[0, 0], [8, 0], [-4, 8], [4, 8], [12, 8]].forEach(([x, y]) => {
    dot(c, x, y, "#a0a0a0", 8); dot(c, x, y, "#949494", 1, 8);
    dot(c, x, y + 7, "#525252", 8); dot(c, x + 7, y, "#5b5b5b", 1, 8);
  });
};
const leaves: Paint = (c) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const v = hash(x, y, 13);
    if (v > 0.2) dot(c, x, y, ["#8f8f8f", "#b5b5b5", "#d6d6d6", "#ffffff"][Math.floor(hash(x, y, 14) * 4)]);
    else dot(c, x, y, "#4a4a4a");
  }
};
const grassEdge = (tint: string): Paint => (c) => {
  speckle(DIRT, 1)(c, 16, 16);
  for (let x = 0; x < 16; x++) for (let y = 0; y < 2 + Math.floor(hash(x, 3, 5) * 3.4); y++) {
    const v = new THREE.Color(tint).multiplyScalar(0.62 + hash(x, y, 7) * 0.4);
    dot(c, x, y, `#${v.getHexString()}`);
  }
};
const frame = (base: Paint, edge: string): Paint => (c) => { base(c, 16, 16); dot(c, 0, 0, edge, 16); dot(c, 0, 15, edge, 16); dot(c, 0, 0, edge, 1, 16); dot(c, 15, 0, edge, 1, 16); };
const chest = frame(tinted(planks, "#a8742c"), "#3b2710");
const sand = (colors: string[]) => speckle(colors, 3);

// A block of metal: a bevelled edge, a raised panel and slanted lights on it.
const plate = (tones: string[]): Paint => (c) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const edge = Math.min(x, y, 15 - x, 15 - y);
    const shine = (x + y + 32) % 11;
    const tone = edge === 0 ? (x + y < 15 ? 5 : 1) : edge === 1 ? (x + y < 15 ? 4 : 2) : edge === 2 ? (x + y < 15 ? 2 : 4) : shine === 0 ? 5 : shine === 1 || shine === 10 ? 4 : hash(x, y, 41) > 0.82 ? 4 : 3;
    dot(c, x, y, tones[tone]);
  }
};
// Dark polished stone with a carved line, and a gold trim.
const polished: Paint = (c) => {
  strokes(["#4a4a52", "#4a4a52", "#53535c", "#42424a"], 51, 7)(c, 16, 16);
  dot(c, 0, 0, "#7b7b87", 16); dot(c, 0, 0, "#6a6a75", 1, 16); dot(c, 0, 15, "#26262c", 16); dot(c, 15, 0, "#2f2f36", 1, 16);
};
const gold: Paint = (c) => { strokes(["#f2c53d", "#e8b52e", "#ffd95c"], 52, 5)(c, 16, 16); dot(c, 0, 0, "#fff0a3", 16); dot(c, 0, 15, "#a8741a", 16); };
// Smooth stone slab: a pale plate with a darker rim.
const smooth: Paint = (c) => { strokes(["#a3a3a3", "#9d9d9d", "#a9a9a9", "#979797"], 61, 5)(c, 16, 16); dot(c, 0, 0, "#bdbdbd", 16); dot(c, 0, 0, "#b2b2b2", 1, 16); dot(c, 0, 15, "#6f6f6f", 16); dot(c, 15, 0, "#7a7a7a", 1, 16); };
// Stone bricks, a few of them cracked.
const cracked: Paint = (c) => { bricks(c, 16, 16); [[3, 1], [4, 2], [4, 3], [5, 4], [6, 5], [11, 9], [10, 10], [10, 11], [9, 12], [8, 13], [13, 3], [12, 4]].forEach(([x, y]) => dot(c, x, y, "#4a4a4a")); };
// The table on which armour is upgraded: dark iron on top of planks.
const smithTop: Paint = (c) => { strokes(["#3a3d46", "#40434d", "#343740"], 63, 5)(c, 16, 16); dot(c, 0, 0, "#5b5f6b", 16); dot(c, 0, 15, "#22242a", 16); dot(c, 3, 4, "#7d828f", 7, 2); dot(c, 9, 5, "#8a5a32", 2, 7); dot(c, 3, 10, "#23252b", 4, 3); };
const smithSide: Paint = (c) => { tinted(planks, "#5d3b26")(c, 16, 16); dot(c, 0, 0, "#40434d", 16, 4); dot(c, 0, 4, "#22242a", 16); dot(c, 0, 0, "#5b5f6b", 16); [2, 12].forEach((x) => dot(c, x, 1, "#8b909c", 2, 2)); dot(c, 3, 7, "#8b909c", 2, 6); dot(c, 2, 6, "#a9aeb9", 4, 2); dot(c, 10, 6, "#a9aeb9", 1, 7); dot(c, 11, 7, "#8b909c", 2, 5); };
const barrelSide: Paint = (c) => { tinted(planks, "#9a6f3e")(c, 16, 16); [2, 12].forEach((y) => { dot(c, 0, y, "#5b5f6b", 16, 2); dot(c, 0, y, "#8b909c", 16); }); };
const soulsand: Paint = (c) => {
  speckle(["#3b2b22", "#46342a", "#513d31", "#5b4639", "#665042"], 24)(c, 16, 16);
  [[2, 3], [9, 2], [5, 9], [11, 10]].forEach(([x, y]) => { dot(c, x, y, "#2a1d17", 3, 2); dot(c, x + 1, y + 2, "#2a1d17"); dot(c, x, y - 1, "#735b4b", 3); });
};

// name → [top, side, front]. A "#tint" may follow the name after a colon.
function painters(name: string, tint: string): [Paint, Paint, Paint?] {
  switch (name) {
    case "grass": return [tinted(speckle(GREYS, 2), tint), grassEdge(tint)];
    case "dirt": return [speckle(DIRT, 1), speckle(DIRT, 1)];
    case "stone": return [strokes(STONE, 5, 4), strokes(STONE, 5, 4)];
    case "deepslate": { const p = strokes(["#505055", "#505055", "#46464b", "#5c5c62", "#3a3a3f"], 8, 6); return [p, p]; }
    case "cobble": return [cobble, cobble];
    case "bricks": { const p = tint ? tinted(bricks, tint) : bricks; return [p, p]; }
    case "planks": { const p = tinted(planks, tint); return [p, p]; }
    case "log": return [rings, tinted(bark, tint)];
    case "leaves": { const p = tinted(leaves, tint); return [p, p]; }
    case "wool": { const p = tinted(strokes(["#ffffff", "#f2f2f2", "#dcdcdc", "#e8e8e8"], 11, 3), tint); return [p, p]; }
    case "terra": { const p = tinted(speckle(["#ffffff", "#f6f6f6", "#ececec"], 12), tint); return [p, p]; }
    case "sand": { const p = sand(["#dbcfa3", "#dbcfa3", "#e3dbb0", "#d1c090", "#e7e4bb"]); return [p, p]; }
    case "redsand": { const p = sand(["#be6621", "#be6621", "#c96f27", "#ad5a1c", "#d27d35"]); return [p, p]; }
    case "sandstone": return [sand(["#e0d6aa", "#dcd19f"]), (c) => { strokes(["#dccf9c", "#d6c78f", "#e3d9ab"], 9, 6)(c, 16, 16); dot(c, 0, 0, "#e9e2b8", 16, 3); dot(c, 0, 3, "#b9a877", 16); dot(c, 0, 10, "#c4b27f", 16); }];
    case "snow": return [speckle(["#ffffff", "#f8fdfd", "#eef7f8"], 15), (c) => { speckle(DIRT, 1)(c, 16, 16); for (let x = 0; x < 16; x++) dot(c, x, 0, "#f5fbfb", 1, 2 + Math.floor(hash(x, 3, 5) * 3.4)); }];
    case "netherrack": { const p = strokes(["#6f2a2a", "#7d3535", "#5a1f1f", "#8f4a47", "#4a1717"], 16, 3); return [p, p]; }
    case "endstone": { const p = strokes(["#dedea3", "#e6e6b4", "#d2d293", "#c3c384", "#eeeec5"], 17, 3); return [p, p]; }
    case "cactus": return [tinted(rings, "#79c95a"), (c) => { speckle(["#4e8a32", "#5a9b3a", "#467c2d"], 18)(c, 16, 16); [1, 5, 9, 13].forEach((x) => dot(c, x, 0, "#2f5a1f", 1, 16)); for (let y = 1; y < 16; y += 4) [3, 11].forEach((x) => dot(c, x, y, "#e9f2c8")); }];
    case "glow": { const p = strokes(["#ffe39a", "#ffcf63", "#fff4cc", "#d99a3c"], 19, 3); return [p, p]; }
    case "soulsand": return [soulsand, soulsand];
    case "diamondblock": { const p = plate(METAL.diamond); return [p, p]; }
    case "netheriteblock": { const p = plate(METAL.netherite); return [p, p]; }
    case "smooth": return [smooth, smooth];
    case "cracked": return [cracked, cracked];
    case "smith": return [smithTop, smithSide];
    case "barrel": return [(c) => { tinted(planks, "#a87b48")(c, 16, 16); dot(c, 0, 0, "#5e4020", 16, 2); dot(c, 0, 14, "#5e4020", 16, 2); dot(c, 0, 0, "#5e4020", 2, 16); dot(c, 14, 0, "#5e4020", 2, 16); dot(c, 6, 6, "#2f1f10", 4, 4); }, barrelSide];
    case "polished": return [polished, polished];
    case "gold": return [gold, gold];
    case "glass": { const p = frame(tinted(speckle(["#ffffff"], 1), "#bfe6f2"), "#f4fbff"); return [p, p]; }
    case "chest": return [chest, (c) => { chest(c, 16, 16); dot(c, 0, 5, "#3b2710", 16); }, (c) => { chest(c, 16, 16); dot(c, 0, 5, "#3b2710", 16); dot(c, 7, 4, "#d9d9d9", 2, 4); dot(c, 7, 7, "#8a8a8a", 2); }];
    case "furnace": return [frame(strokes(STONE, 5, 4), "#565656"), frame(cobble, "#565656"), (c) => { frame(cobble, "#565656")(c, 16, 16); dot(c, 4, 3, "#2b2b2b", 8, 3); dot(c, 3, 9, "#2b2b2b", 10, 5); dot(c, 4, 11, "#ff8a1f", 8, 3); dot(c, 5, 10, "#ffd24a", 2, 3); dot(c, 9, 10, "#ffd24a", 2, 3); }];
    case "craft": return [(c) => { tinted(planks, "#b98d55")(c, 16, 16); dot(c, 0, 0, "#6b4a26", 16, 2); dot(c, 0, 14, "#6b4a26", 16, 2); dot(c, 0, 0, "#6b4a26", 2, 16); dot(c, 14, 0, "#6b4a26", 2, 16); [5, 10].forEach((n) => { dot(c, n, 2, "#7d5a30", 1, 12); dot(c, 2, n, "#7d5a30", 12); }); }, (c) => { tinted(planks, "#a87f4a")(c, 16, 16); dot(c, 0, 0, "#6b4a26", 16, 3); dot(c, 3, 5, "#8d8d8d", 4, 2); dot(c, 4, 7, "#5a3a1c", 1, 6); dot(c, 10, 5, "#c9c9c9", 2, 5); dot(c, 10, 10, "#5a3a1c", 2, 3); }];
    default: { const p = speckle(["#d0d0d0", "#c4c4c4", "#dadada"], 1); return [p, p]; }
  }
}

// The game lights blocks by the direction of the face, not by a lamp.
const SHADE = [0.62, 0.62, 1, 0.5, 0.82, 0.82];
export function blockMaterials(kind: string, light: THREE.Color) {
  const [name, tint = ""] = kind.split(":");
  const [top, side, front] = painters(name, tint);
  const [topMap, sideMap] = [pixelCanvas(16, 16, top), pixelCanvas(16, 16, side)];
  const frontMap = front ? pixelCanvas(16, 16, front) : sideMap;
  const bottom = name === "grass" || name === "snow" ? pixelCanvas(16, 16, speckle(DIRT, 1)) : topMap;
  const bright = name === "glow" ? 1.25 : 1;
  return [sideMap, sideMap, topMap, bottom, frontMap, sideMap].map((map, i) => new THREE.MeshBasicMaterial({ map, color: light.clone().multiplyScalar(name === "glow" ? bright : SHADE[i]) }));
}

// A spruce trapdoor with four windows.
export const hatchTexture = () => pixelCanvas(16, 16, (c) => {
  tinted(planks, "#8a6237")(c, 16, 16);
  dot(c, 0, 0, "#4d3519", 16, 2); dot(c, 0, 14, "#4d3519", 16, 2); dot(c, 0, 0, "#4d3519", 2, 16); dot(c, 14, 0, "#4d3519", 2, 16); dot(c, 7, 2, "#5d4222", 2, 12); dot(c, 2, 7, "#5d4222", 12, 2);
  [[3, 3], [10, 3], [3, 10], [10, 10]].forEach(([x, y]) => c.clearRect(x, y, 3, 3));
  dot(c, 1, 3, "#b9bcc6", 1, 2); dot(c, 1, 11, "#b9bcc6", 1, 2);
});
export const paneTexture = () => pixelCanvas(16, 16, (c) => {
  dot(c, 0, 0, "#d9f1f7", 16); dot(c, 0, 15, "#a9ccd6", 16); dot(c, 0, 0, "#d9f1f7", 1, 16); dot(c, 15, 0, "#a9ccd6", 1, 16);
  [[3, 6], [4, 5], [5, 4], [6, 3], [9, 12], [10, 11], [11, 10], [12, 9], [11, 12], [12, 11]].forEach(([x, y]) => dot(c, x, y, "#ffffff"));
});

export const waterTexture = (lava: boolean) => {
  const map = pixelCanvas(16, 16, strokes(lava ? ["#e2560e", "#f28a1c", "#c93f08", "#ffb93b"] : ["#3f76e4", "#4a82ec", "#3568d0", "#5c92f2"], 23, 6));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(11, 11);
  return map;
};

export const tuftTexture = (tint: string, flower = "") => pixelCanvas(16, 16, (c) => {
  for (let i = 0; i < 9; i++) {
    const x = 1 + Math.floor(hash(i, 1, 31) * 14), tall = 3 + Math.floor(hash(i, 2, 31) * 6);
    const v = new THREE.Color(tint).multiplyScalar(0.7 + hash(i, 3, 31) * 0.45);
    if (!flower) { dot(c, x, 16 - tall, `#${v.getHexString()}`, 1, tall); dot(c, x + (i % 2 ? 1 : -1), 16 - Math.floor(tall / 2), `#${v.getHexString()}`, 1, Math.floor(tall / 2)); }
  }
  if (flower) { dot(c, 7, 8, "#3f8a2a", 1, 8); dot(c, 8, 12, "#4f9c36", 2, 1); dot(c, 6, 5, flower, 3, 3); dot(c, 5, 6, flower, 5, 1); dot(c, 7, 6, "#ffe36b"); }
});

// Armour --------------------------------------------------------------------
const METAL = {
  netherite: ["#0f0c0d", "#262123", "#3d3537", "#574e51", "#7c7074", "#b3a6aa"],
  diamond: ["#07363c", "#11666a", "#1c9c98", "#2fd0c1", "#79f3e2", "#e6fffb"],
};
export type Piece = "helmet" | "chest" | "sleeve" | "belt" | "leg" | "boot";

// Each side is drawn by hand: 0 is the darkest tone, 5 the shine, a dot is a hole.
// The left edge of a "side" is the front of the player. The pieces lie on whole
// boxes of the body, so the parts without metal are dots.
type Side = "front" | "back" | "side" | "top";
const none = (rows: number, width = 4) => Array.from({ length: rows }, () => ".".repeat(width));
const ART: Record<Piece, Record<Side, string[]>> = {
  // A cap with a brow, open at the face, with guards on both cheeks.
  helmet: {
    front: ["24555542", "35444453", "24333342", "35555553", "14....41", "13....31", "12....21", "01....10"],
    side: ["24555442", "35444431", "24333321", "35555541", "14333321", "13322221", "12211110", "0110...."],
    back: ["24555542", "35444453", "24333342", "35555553", "13333331", "12322321", "12222221", "01111110"],
    top: ["12344321", "24455442", "34455443", "34455443", "34455443", "34455443", "24455442", "12344321"],
  },
  // Two breast plates with a seam between them, then two rows of belly plates.
  chest: {
    front: ["14....41", "154..451", "15544551", "14533541", "13422431", "01211210", "13444431", "12333321", "01222210", ".012210.", ...none(2, 8)],
    side: ["....", "1331", "1441", "1331", "1221", "0110", "1331", "1221", "0110", "....", "....", "...."],
    back: ["14444441", "15555551", "14533541", "14422441", "13422431", "01211210", "13444431", "12333321", "01222210", ".012210.", ...none(2, 8)],
    top: ["14444441", "15....51", "15....51", "14444441"],
  },
  // A round shoulder, a rim under it and a short sleeve.
  sleeve: { front: ["2442", "4554", "3443", "1221", "2332", "0110", ...none(6)], side: ["2442", "4554", "3443", "1221", "2332", "0110", ...none(6)], back: ["2442", "3443", "2332", "1221", "2332", "0110", ...none(6)], top: ["2442", "4554", "4554", "2442"] },
  belt: { front: [...none(8, 8), "01111110", "13355331", "12344321", "01222210"], side: [...none(8), "0110", "1331", "1221", "0110"], back: [...none(8, 8), "01111110", "13333331", "12222221", "01111110"], top: none(4, 8) },
  // A thigh plate, a bright knee and the shin, which goes into the boot.
  leg: { front: ["1331", "1441", "1331", "0110", "2552", "1441", "0110", "1331", "1221", "0110", ...none(2)], side: ["1331", "1331", "1221", "0110", "1441", "1331", "0110", "1221", "1221", "0110", ...none(2)], back: ["1331", "1331", "1221", "0110", "1331", "1221", "0110", "1221", "1221", "0110", ...none(2)], top: none(4) },
  boot: { front: [...none(6), "2552", "0110", "1331", "1441", "2442", "0110"], side: [...none(6), "2442", "0110", "1331", "4331", "4321", "0000"], back: [...none(6), "2442", "0110", "1331", "1331", "1221", "0000"], top: none(4) },
};

// One pixel of armour is as large as one pixel of the skin under it.
export function armorMaterials(kind: "netherite" | "diamond", piece: Piece, size: [number, number, number]) {
  const metal = METAL[kind];
  const face = (side: Side, w: number, h: number, flip = false) => {
    const rows = ART[piece][side];
    const map = pixelCanvas(w, h, (c) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const row = rows[Math.floor(((y + 0.5) * rows.length) / h)];
        const tone = row[Math.floor((((flip ? w - 1 - x : x) + 0.5) * row.length) / w)];
        if (tone !== ".") dot(c, x, y, metal[Number(tone)]);
      }
    });
    // White where there is metal: the glint is shown only there.
    const mask = pixelCanvas(w, h, (c) => { dot(c, 0, 0, "#000", w, h); rows.forEach((row, y) => [...row].forEach((tone, x) => { if (tone !== ".") dot(c, flip ? w - 1 - x : x, y, "#fff"); })); });
    // A little light of its own keeps the metal bright on the shaded side.
    return new THREE.MeshLambertMaterial({ map, emissiveMap: map, emissive: new THREE.Color(0.1, 0.1, 0.1), alphaTest: 0.5, side: THREE.DoubleSide, userData: { mask } });
  };
  const [w, h, d] = size;
  return [face("side", d, h), face("side", d, h, true), face("top", w, d), new THREE.MeshLambertMaterial({ color: metal[0], visible: piece === "boot" }), face("front", w, h), face("back", w, h)];
}
