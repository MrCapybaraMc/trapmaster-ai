// Pixel pictures of armour metals as small SVG files inside the page: a seamless
// background tile and a chestplate icon for every armour in the picker.
export type Metal = "diamond" | "plain" | "netherite";
const TONES: Record<Metal, string[]> = {
  diamond: ["#0d5450", "#1a8a84", "#27b3ab", "#3bd6cc", "#74efe4", "#d9fffb"],
  plain: ["#14595f", "#22808a", "#3a9fa8", "#56b8bf", "#83d2d6", "#c9f1f2"],
  netherite: ["#1b1618", "#2b2527", "#3d3638", "#4d4548", "#665d60", "#93878a"],
};

function picture(rows: string[], tones: string[], scale: number) {
  const paths = tones.map(() => "");
  rows.forEach((row, y) => { for (const run of row.matchAll(/(\d)\1*/g)) paths[Number(run[1])] += `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`; });
  const [w, h] = [rows[0].length, rows.length];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${paths.map((d, i) => (d ? `<path d="${d}" fill="${tones[i]}"/>` : "")).join("")}</svg>`)}`;
}

// Riveted plates with a slanted shine, two in a row and shifted like bricks.
const PLATE = ["4444444444444443", "4333333333333321", "4353333322333321", "4333333223334321", "4333332233343321", "4333322333433321", "4333223334333321", "4332233343333321", "4322333433333321", "4323334333333321", "4333343333333321", "4333433333333321", "4334333333333521", "4333333333333321", "3222222222222211", "3111111111111110"];
const SHEET = [...PLATE.map((row) => row + row), ...PLATE.map((row) => row.slice(8) + row + row.slice(0, 8))];
export const METAL_TILE = Object.fromEntries((Object.keys(TONES) as Metal[]).map((metal) => [metal, `url("${picture(SHEET, TONES[metal], 3)}")`])) as Record<Metal, string>;

const HALF = ["..000...", ".04430..", "0454330.", "04554330", "04543333", "04433343", ".0033344", "..013445", "..013444", "..013333", "..012333", "..013343", "..012332", "..001222", "....0000"];
export const chestplate = (metal: Metal) => picture(HALF.map((row) => row + [...row].reverse().map((tone) => (tone > "1" ? String(Number(tone) - (tone === "2" ? 1 : 0)) : tone)).join("")), TONES[metal], 4);
