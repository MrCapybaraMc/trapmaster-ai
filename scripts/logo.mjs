// Draws the TRAP MASTERS sign and the tab icon. Run: node scripts/logo.mjs
// The A of TRAP is a dripstone, the T of MASTERS is a sticky piston.
import { writeFileSync } from "node:fs";

const FONT = {
  T: ["111111", "111111", "001100", "001100", "001100", "001100", "001100", "001100"],
  R: ["111110", "111111", "110011", "111111", "111110", "110110", "110011", "110011"],
  P: ["111110", "111111", "110011", "111111", "111110", "110000", "110000", "110000"],
  M: ["11000011", "11100111", "11111111", "11111111", "11011011", "11000011", "11000011", "11000011"],
  A: ["011110", "111111", "110011", "110011", "111111", "111111", "110011", "110011"],
  S: ["011111", "111111", "110000", "111110", "011111", "000011", "111111", "111110"],
  E: ["111111", "111111", "110000", "111110", "111110", "110000", "111111", "111111"],
};
const hash = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };

// Colours from dark to light: the side under a letter, its body, its lit edge.
const STEEL = { deep: ["#4a4c58", "#3d3f4a"], body: ["#c9ccd6", "#b9bcc8", "#d7dae2", "#a9adba"], lit: "#ffffff", low: "#8b8f9d" };
const REDSTONE = { deep: ["#5c0d08", "#480906"], body: ["#e0281a", "#cf2014", "#f03a28", "#b81a10"], lit: "#ff8d78", low: "#8f130b" };

class Sheet {
  constructor() { this.cells = new Map(); }
  set(x, y, color) { this.cells.set(`${x},${y}`, color); }
  has(x, y) { return this.cells.has(`${x},${y}`); }
  // Everything drawn so far gets a dark side below it and one dark outline.
  finish(deep, line = "#14090a") {
    const at = [...this.cells.keys()].map((key) => key.split(",").map(Number));
    for (let d = 1; d <= 3; d++) at.forEach(([x, y]) => { if (!this.has(x, y + d)) this.set(x, y + d, deep(x, y + d)); });
    [...this.cells.keys()].map((key) => key.split(",").map(Number)).forEach(([x, y]) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (!this.has(x + a, y + b)) this.set(x + a, y + b, line); });
  }
  svg(pad = 0, extra = "") {
    const at = [...this.cells].map(([key, color]) => [...key.split(",").map(Number), color]);
    const [x0, y0] = [Math.min(...at.map((c) => c[0])) - pad, Math.min(...at.map((c) => c[1])) - pad];
    const [w, h] = [Math.max(...at.map((c) => c[0])) - x0 + 1 + pad, Math.max(...at.map((c) => c[1])) - y0 + 1 + pad];
    const paths = {};
    for (let y = 0; y < h; y++) for (let x = 0; x < w;) {
      const color = this.cells.get(`${x + x0},${y + y0}`);
      let run = 1;
      while (x + run < w && this.cells.get(`${x + run + x0},${y + y0}`) === color) run++;
      if (color) paths[color] = `${paths[color] ?? ""}M${x} ${y}h${run}v1h-${run}z`;
      x += run;
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 4}" height="${h * 4}" shape-rendering="crispEdges">${extra}${Object.entries(paths).map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join("")}</svg>\n`;
  }
}

function letter(sheet, rows, ox, oy, ink, seed) {
  const on = (x, y) => rows[y >> 1]?.[x >> 1] === "1";
  for (let y = 0; y < rows.length * 2; y++) for (let x = 0; x < rows[0].length * 2; x++) {
    if (!on(x, y)) continue;
    const color = !on(x, y - 1) || !on(x - 1, y) ? ink.lit : !on(x, y + 1) || !on(x + 1, y) ? ink.low : ink.body[Math.floor((hash(x, y, seed) * 0.5 + hash(x >> 1, y >> 1, seed + 3) * 0.5) * ink.body.length)];
    sheet.set(ox + x, oy + y, color);
  }
}

// Half widths from the tip to the foot.
const CONE = [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 5, 5, 6, 6, 6, 6];
const DRIP = ["#5d3f30", "#7a5543", "#8f6853", "#a67d66", "#c39c82", "#e0bfa4"];
function dripstone(sheet, cx, y0, down = false) {
  CONE.forEach((half, i) => {
    const y = down ? y0 + CONE.length - 1 - i : y0 + i;
    for (let x = -half; x < half; x++) {
      if (!down && i > 13 && x >= -2 && x < 2) continue; // the gap that makes it an A
      const side = (x + 0.5) / half;
      const ring = [3, 6, 9, 12].includes(i);
      const tone = Math.round(3.4 - side * 1.9 + (hash(x, i, 5) - 0.5) * 1.7 - (ring ? 1.1 : 0) + ([4, 7, 10, 13].includes(i) ? 0.8 : 0));
      sheet.set(cx + x, y, DRIP[Math.max(0, Math.min(5, tone))]);
    }
  });
}

const SLIME = ["#9be07f", "#6cc24a", "#4a9a33", "#c9f5b0"];
const WOOD = ["#c9a062", "#b0874c", "#8f6a38", "#dcb87c"];
const COBBLE = ["#8f8f94", "#74747a", "#5b5b61", "#a9a9af"];
function piston(sheet, ox, y0, wide = 12, arm = 7, foot = 4, base = 8) {
  const pick = (tones, x, y) => tones[Math.floor(hash(x, y, 8) * 3)];
  for (let x = 0; x < wide; x++) {
    for (let y = 0; y < 2; y++) sheet.set(ox + x, y0 + y, y === 0 ? (x % 5 === 1 ? "#effde3" : SLIME[3]) : pick(SLIME, x, y));
    for (let y = 2; y < 6; y++) sheet.set(ox + x, y0 + y, y === 5 ? "#6f5029" : x === 0 ? WOOD[3] : x === wide - 1 ? WOOD[2] : pick(WOOD, x >> 1, y));
  }
  // Slime runs down over the wood.
  [[1, 2], [1, 3], [4, 2], [5, 2], [5, 3], [5, 4], [9, 2], [9, 3], [10, 2]].forEach(([x, y]) => sheet.set(ox + x, y0 + y, y === 2 ? SLIME[1] : SLIME[0]));
  const mid = ox + wide / 2;
  for (let y = 6; y < 6 + arm; y++) for (let x = -2; x < 2; x++) sheet.set(mid + x, y0 + y, [WOOD[3], WOOD[0], WOOD[1], WOOD[2]][x + 2]);
  for (let y = 0; y < foot; y++) for (let x = 0; x < base; x++) sheet.set(mid - base / 2 + x, y0 + 6 + arm + y, y === 0 ? "#c4c4ca" : x === base - 1 || y === foot - 1 ? COBBLE[2] : pick(COBBLE, x, y));
}

function word(sheet, text, x, y, ink, seed) {
  for (const [i, sign] of [...text].entries()) {
    if (sign === "^") { dripstone(sheet, x + 6, y - 2); x += 14; }
    else if (sign === "!") { piston(sheet, x, y - 1); x += 14; }
    else { letter(sheet, FONT[sign], x, y, ink, seed + i); x += FONT[sign][0].length * 2 + 2; }
  }
  return x - 2;
}
const under = (split) => (x, y) => (split(x, y) ? STEEL : REDSTONE).deep[(x + y) & 1];

const line = new Sheet();
const end = word(line, "TR^P", 0, 0, STEEL, 1);
word(line, "MAS!ERS", end + 6, 0, REDSTONE, 9);
line.finish(under((x) => x < end + 3));
writeFileSync("public/logo.svg", line.svg());

const stacked = new Sheet();
word(stacked, "TR^P", 23, 0, STEEL, 1);
word(stacked, "MAS!ERS", 0, 25, REDSTONE, 9);
stacked.finish(under((x, y) => y < 22));
writeFileSync("public/logo-stacked.svg", stacked.svg());

// The tab icon: a piston pushing its catch up into a dripstone.
const icon = new Sheet();
dripstone(icon, 14, 0, true);
piston(icon, 6, 16, 16, 3, 4, 14);
icon.finish((x, y) => ["#3a2a20", "#2c2018"][(x + y) & 1]);
writeFileSync("app/icon.svg", icon.svg());
