// Draws a small ghost from a name and a description. Our own pixels: nobody's
// picture is copied. The same name always gives the same ghost.
const BODY = ["................", ".....oooooo.....", "....ollllllo....", "...ollmmmmmmo...", "..ollmmmmmmmmo..", "..olmmmmmmmmmo..", "..olmmmmmmmmmo..", "..olmmmmmmmmmo..", "..olmmmmmmmmmo..", "..olmmmmmmmmdo..", "..olmmmmmmmmdo..", "..ommmmmmmmmdo..", "..ommmmmmmmddo..", "..ommdmmmmdmdo..", "..odo.odddo.do..", "...o...ooo...o.."];
const EXTRAS: [RegExp, string, string[], Record<string, string>][] = [
  [/kr[óo]l|ksi[ęe][żz]|cesarz|crown|king|queen|prince|emperor/i, "crown", ["...y..y..y..y...", "...yyyryybyyy...", "...yyyyyyyyyy..."], { y: "#ffd34d", r: "#e0301c", b: "#2f7fe0" }],
  [/czarodziej|wied[źz]m|mag(ia|iczn|ic)|witch|wizard|sorcer/i, "hat", [".......pp.......", "......pppp......", ".....ppyypp.....", "..pppppppppppp.."], { p: "#4b2a86", y: "#ffd34d" }],
  [/demon|diab|devil|piek[łl]|\bhell/i, "horns", ["..r..........r..", "..rr........rr..", "...rr......rr..."], { r: "#c8281c" }],
  [/kot|\bcat\b|lis\b|fox|wilk|wolf/i, "ears", ["..kk........kk..", "..kpk......kpk..", "..kppk....kppk.."], { k: "#2a2226", p: "#ff9fb8" }],
  [/dziewczyn|kobiet|bogini|girl|woman|goddess|actress|aktork|piosenkark|singer/i, "bow", ["..........rr.rr.", "..........rrwrr.", "..........rr.rr."], { r: "#e94f8a", w: "#ffffff" }],
  [/rycer|wojown|[żz]o[łl]nier|knight|warrior|soldier|guardian|stra[żz]nik/i, "helmet", ["......rrrr......", "....gggggggg....", "...gGGggggggg...", "...gggggggggg..."], { g: "#8d96a6", G: "#d7dde8", r: "#c8281c" }],
];
const COLOURS: [RegExp, number, number][] = [
  [/czerwon|\bred\b|krew|krwaw|blood|ogie[ńn]|fire/i, 6, 80], [/pomara[ńn]cz|orange/i, 26, 88], [/[żz][óo][łl]t|z[łl]ot|yellow|gold/i, 46, 88], [/zielon|green|las\b|forest|natur/i, 130, 55],
  [/niebiesk|b[łl][ęe]kit|\bblue\b|wod[ay]|water|ocean|morz|\bsea\b|l[óo]d|\bice/i, 208, 78], [/fiolet|purple|violet|magi/i, 274, 66], [/r[óo][żz]ow|pink/i, 332, 78], [/czarn|black|mrok|dark|shadow|cie[ńn]/i, 260, 14], [/bia[łl]|white|[śs]nieg|snow|prawd|truth/i, 205, 24],
];
export const GHOST_MOODS = ["idle", "think", "talk", "write", "win", "lose"] as const;
export type GhostMood = (typeof GHOST_MOODS)[number];
const FACES: Record<GhostMood, [number, number, number, number][]> = {
  idle: [[5, 6, 2, 3], [9, 6, 2, 3]], think: [[6, 5, 2, 2], [10, 5, 2, 2], [7, 10, 2, 1]], talk: [[5, 6, 2, 2], [9, 6, 2, 2], [6, 9, 4, 3]],
  write: [[5, 8, 2, 2], [9, 8, 2, 2]], win: [[5, 6, 2, 1], [4, 7, 1, 1], [7, 7, 1, 1], [9, 6, 2, 1], [8, 7, 1, 1], [11, 7, 1, 1], [6, 9, 4, 1], [7, 10, 2, 1]], lose: [[5, 7, 2, 1], [9, 7, 2, 1], [6, 11, 1, 1], [7, 10, 2, 1], [9, 11, 1, 1]],
};

export function drawGhost(name: string, about: string, mood: GhostMood) {
  const text = `${name} ${about}`;
  let seed = 7;
  for (const letter of name.toLowerCase()) seed = (seed * 31 + letter.codePointAt(0)!) % 100003;
  const [, h, s] = COLOURS.find(([pattern]) => pattern.test(text)) ?? [null, seed % 360, 60];
  const ink: Record<string, string> = { o: `hsl(${h} ${s}% 22%)`, l: `hsl(${h} ${s}% 88%)`, m: `hsl(${h} ${s}% 72%)`, d: `hsl(${h} ${s}% 55%)` };
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 160;
  const pen = canvas.getContext("2d")!;
  const put = (x: number, y: number, w: number, ht: number, color: string) => { pen.fillStyle = color; pen.fillRect(x * 8 + 16, y * 8 + 24, w * 8, ht * 8); };
  const paint = (rows: string[], colors: Record<string, string>, top: number) => rows.forEach((row, y) => [...row].forEach((cell, x) => { if (colors[cell]) put(x, y + top, 1, 1, colors[cell]); }));
  paint(BODY, ink, 0);
  FACES[mood].forEach(([x, y, w, ht]) => put(x, y, w, ht, ink.o));
  if (mood === "idle") { put(5, 6, 1, 1, "#fff"); put(9, 6, 1, 1, "#fff"); }
  put(4, 9, 1, 1, "#ff9fb8"); put(11, 9, 1, 1, "#ff9fb8");
  const extra = EXTRAS.find(([pattern]) => pattern.test(text));
  if (extra) paint(extra[2], extra[3], 2 - extra[2].length);
  if (mood === "think") [[14, 3], [15, 1], [16, -1]].forEach(([x, y]) => put(x, y, 1, 1, "#fff"));
  if (mood === "write") { put(11, 11, 1, 3, "#c99058"); put(12, 9, 1, 3, "#c99058"); put(10, 14, 1, 1, "#17110f"); }
  return canvas.toDataURL("image/png");
}
