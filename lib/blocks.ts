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
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

const hash = (x: number, y: number, seed: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const dot = (c: CanvasRenderingContext2D, x: number, y: number, color: string, w = 1, h = 1) => { c.fillStyle = color; c.fillRect(x, y, w, h); };

// Every pixel gets one of the colours; repeated colours are more common.
const speckle = (colors: string[], seed: number): Paint => (c, w, h) => {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) dot(c, x, y, colors[Math.floor(hash(x, y, seed) * colors.length)]);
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

const GREYS = ["#ffffff", "#e8e8e8", "#d2d2d2", "#d2d2d2", "#bcbcbc", "#a4a4a4"];
const DIRT = ["#866043", "#866043", "#79553a", "#79553a", "#966c4a", "#b9855c", "#593d29", "#6c6c6c"];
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

export const waterTexture = (lava: boolean) => {
  const map = pixelCanvas(16, 16, strokes(lava ? ["#e2560e", "#f28a1c", "#c93f08", "#ffb93b"] : ["#3f76e4", "#4a82ec", "#3568d0", "#5c92f2"], 23, 6));
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(11, 11);
  return map;
};

export const tuftTexture = (tint: string, flower = "") => pixelCanvas(16, 16, (c) => {
  for (let i = 0; i < 9; i++) {
    const x = 1 + Math.floor(hash(i, 1, 31) * 14), tall = 4 + Math.floor(hash(i, 2, 31) * 9);
    const v = new THREE.Color(tint).multiplyScalar(0.7 + hash(i, 3, 31) * 0.45);
    if (!flower) { dot(c, x, 16 - tall, `#${v.getHexString()}`, 1, tall); dot(c, x + (i % 2 ? 1 : -1), 16 - Math.floor(tall / 2), `#${v.getHexString()}`, 1, Math.floor(tall / 2)); }
  }
  if (flower) { dot(c, 7, 8, "#3f8a2a", 1, 8); dot(c, 8, 12, "#4f9c36", 2, 1); dot(c, 6, 5, flower, 3, 3); dot(c, 5, 6, flower, 5, 1); dot(c, 7, 6, "#ffe36b"); }
});

// Armour --------------------------------------------------------------------
const METAL = {
  netherite: ["#1f1a1c", "#312a2c", "#443b3e", "#504a4d", "#6b6367", "#8a8085"],
  diamond: ["#0c4a47", "#17807b", "#2bb8b0", "#3fdcd2", "#7af2e6", "#d4fffa"],
};
export type Piece = "helmet" | "chest" | "sleeve" | "belt" | "leg" | "boot";

// One pixel of armour is as large as one pixel of the skin under it.
export function armorMaterials(kind: "netherite" | "diamond", piece: Piece, size: [number, number, number]) {
  const metal = METAL[kind];
  const face = (side: "front" | "back" | "side" | "top", width: number, height: number) => {
    const [w, h] = [Math.max(2, Math.round(width)), Math.max(2, Math.round(height))];
    const map = pixelCanvas(w, h, (c) => {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const n = hash(x, y, piece.length * 7 + side.length);
        let tone = n > 0.78 ? 4 : n > 0.3 ? 3 : 2;
        if (y === 0 || x === 0) tone = 4;
        if (y === h - 1 || x === w - 1) tone = 1;
        if (side === "top" && piece === "helmet" && (x === Math.floor(w / 2) || x === Math.floor(w / 2) - 1)) tone = 5;
        if (piece === "chest" && side === "front") {
          if (y === 5 || (x === Math.floor(w / 2) && y > 5)) tone = 1;
          if (y === 6 || y === 2) tone = 5;
          if (y > 8 && (x < 2 || x > w - 3)) tone = 1;
        }
        if (piece === "belt") tone = y === 0 ? 5 : 1;
        if (piece === "sleeve" && y === 1) tone = 5;
        if (piece === "leg" && side === "front" && y > 3 && y < 7 && x > 0 && x < w - 1) tone = y === 4 ? 5 : 3;
        if (piece === "boot" && y >= h - 2) tone = y === h - 1 ? 0 : 2;
        dot(c, x, y, metal[tone]);
      }
      const hole = (x: number, y: number, a: number, b: number) => c.clearRect(x, y, a, b);
      if (piece === "helmet" && side === "front") {
        // Open face with a guard down the nose and along the cheeks.
        hole(1, 3, w - 2, h - 3);
        [0, w - 1].forEach((x) => { for (let y = 3; y < h - 1; y++) dot(c, x, y, metal[y % 3 ? 3 : 2]); hole(x, h - 1, 1, 1); });
        dot(c, Math.floor(w / 2) - 1, 2, metal[5], 2, 3);
        dot(c, 0, 2, metal[1], w); dot(c, Math.floor(w / 2) - 1, 2, metal[5], 2);
      }
      if (piece === "helmet" && side === "side") { hole(0, h - 2, w, 2); }
      if (piece === "helmet" && side === "back") hole(0, h - 1, w, 1);
      if (piece === "chest" && side !== "top" && side !== "side") { hole(3, 0, w - 6, 1); hole(0, h - 1, 1, 1); hole(w - 1, h - 1, 1, 1); }
      if (piece === "sleeve" && side !== "top") { hole(0, h - 1, 1, 1); hole(w - 1, h - 1, 1, 1); }
      if (piece === "leg" && side !== "top") hole(Math.floor(w / 2), h - 1, 1, 1);
    });
    return new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
  };
  const [w, h, d] = size;
  return [face("side", d, h), face("side", d, h), face("top", w, d), new THREE.MeshLambertMaterial({ color: metal[1], visible: piece === "boot" }), face("front", w, h), face("back", w, h)];
}
