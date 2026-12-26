// A chestplate icon for every armour in the picker, as a small SVG inside the page.
export type Metal = "diamond" | "plain" | "netherite";
const TONES: Record<Metal, string[]> = {
  diamond: ["#0f6f70", "#1c9c98", "#2cc4bb", "#4ae6d6", "#86f2e5", "#cdfbf5"],
  plain: ["#14595f", "#22808a", "#3a9fa8", "#56b8bf", "#83d2d6", "#c9f1f2"],
  netherite: ["#1b1618", "#2b2527", "#3d3638", "#4d4548", "#665d60", "#93878a"],
};

function picture(rows: string[], tones: string[], scale: number) {
  const paths = tones.map(() => "");
  rows.forEach((row, y) => { for (const run of row.matchAll(/(\d)\1*/g)) paths[Number(run[1])] += `M${run.index} ${y}h${run[0].length}v1h-${run[0].length}z`; });
  const [w, h] = [rows[0].length, rows.length];
  return `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">${paths.map((d, i) => (d ? `<path d="${d}" fill="${tones[i]}"/>` : "")).join("")}</svg>`)}`;
}

const HALF = ["..000...", ".04430..", "0454330.", "04554330", "04543333", "04433343", ".0033344", "..013445", "..013444", "..013333", "..012333", "..013343", "..012332", "..001222", "....0000"];
export const chestplate = (metal: Metal) => picture(HALF.map((row) => row + [...row].reverse().map((tone) => (tone > "1" ? String(Number(tone) - (tone === "2" ? 1 : 0)) : tone)).join("")), TONES[metal], 4);
