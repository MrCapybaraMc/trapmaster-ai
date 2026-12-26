/* eslint-disable @next/next/no-img-element */

// The characters of the chat bot are pixel art, like in the game.
// Femme Soule has only a flame here: the Owner gives her a picture in the panel.
// Zapadek himself is the redstone robot.
export type Mood = "idle" | "think" | "win" | "lose";
type Rect = [x: number, y: number, w: number, h: number, color: string];
type Eye = [number, number, number, number][];
// "given" characters belong only to the people who got them from the Owner or a HeadAdmin.
type Bot = { name: string; creator?: boolean; staff?: boolean; given?: boolean } & ({ body: Rect[]; eyes: Eye; ink: string } | { rows: string[]; ink: Record<string, string>; eyes: Eye; pupil: string });

const spots = (color: string, cells: [number, number][]): Rect[] => cells.map(([x, y]) => [x, y, 1, 1, color]);
const blink = (mood: Mood) => (mood === "idle" ? "tm-blink" : undefined);

export const BOTS: Record<string, Bot> = {
  robot: {
    name: "Robot z redstone", pupil: "#ff5236", eyes: [[4, 6, 3, 3], [9, 6, 3, 3]],
    rows: [".......RR.......",".......rr.......","..hhhhhhhhhhhh..",".hiiiiiiiiiiRis.",".hiiiiiiiiiiRis.",".hikkkkkkkkkkis.","rhikgkkkkkkgkisr","RhikkkkkkkkkkisR","RhikkkkkkkkkkisR","rhikgkkkkkkgkisr",".hiiiiiiiiiiiis.",".hdwdwdwdwdwdws.",".hwdwdwdwdwdwds.","..ssssssssssss..","....dddRRddd....","...ddhRWWRhddd.."],
    ink: {"R":"#ff5236","r":"#a81a10","W":"#ffe4d6","h":"#f1f3f8","i":"#b9bfcd","s":"#737a8c","d":"#33384a","w":"#f4f6fb","k":"#150a0c","g":"#3a1512"},
  },
  capybara: {
    name: "Kapibara", pupil: "#20130b", eyes: [[3, 6, 2, 2], [11, 6, 2, 2]],
    rows: [".......gGg......","......ooOo......","..dd..oooo..dd..","..dBBBBBBBBBBd..","..BLLBBBBBBBBB..","..BLBBBBBBBBBB..","..BBBBBBBBBBBB..","..BBBBBBBBBBBB..","..BBMMMMMMMMBB..","..BMMnnnnnnMMB..","..BMMNnnnnNMMB..","..BMMMMnnMMMMB..","..dMMMnMMnMMMd..","..ddMMMMMMMMdd..","...dddddddddd...","..dBBBBBBBBBBd.."],
    ink: {"B":"#a8713f","L":"#c99058","d":"#6f4726","M":"#c18c58","n":"#3a2316","N":"#5d3d28","o":"#ff9a24","O":"#ffd08a","g":"#4c9a34","G":"#6cc24a"},
  },
  soul: {
    name: "Femme Soule", given: true, pupil: "#2a0f3a", eyes: [[5, 9, 2, 2], [9, 9, 2, 2]],
    rows: ["................", ".......p........", "......pp........", "......ppp..p....", "...p..pppp.pp...", "...pp.pppppppp..", "...pppPPPPpppp..", "..pppPPPPPPppp..", "..ppPPPPPPPPpp..", "..ppPPPPPPPPpp..", "..ppPPPPPPPPpp..", "..ppPPPPPPPPpp..", "..pppPPPPPPppp..", "...pppppppppp...", "....pppppppp....", "................"],
    ink: { p: "#a74fd0", P: "#edb4ff" },
  },
  sans: {
    name: "Kostek", creator: true, staff: true, pupil: "#ffffff", eyes: [[4, 7, 1, 1], [11, 7, 1, 1]],
    rows: ["................", "....gggggggg....", "...gGGggggggg...", "..gggggggggggg..", "..hhhhhhhhhhhhhh", "..wwwwwwwwwwww..", "..wkkkwwwwkkkw..", "..wkkkwwwwkkkw..", "..wkkkwwwwkkkw..", "..wwwwwkkwwwww..", "..wwwwwwwwwwww..", "...wwwwwwwwww...", "...wkwkwkwkww...", "...ssssssssss...", "................", "................"],
    ink: { g: "#3f9b46", G: "#7ed17f", h: "#26692e", w: "#f1eee4", s: "#c4bfae", k: "#1b1a1e" },
  },
  creeper: {
    name: "Creeper", creator: true, staff: true, ink: "#0b0f0a",
    body: [
      [2, 1, 12, 13, "#5fbf52"], [2, 1, 12, 1, "#8fe07f"], [13, 2, 1, 12, "#3b8a33"], ...spots("#8fe07f", [[3, 3], [6, 2], [10, 3], [12, 6], [3, 9], [11, 11]]), ...spots("#46a03b", [[4, 2], [8, 4], [11, 2], [3, 12], [12, 9], [7, 3]]), ...spots("#c4f2b8", [[9, 2], [5, 12]]),
      [7, 8, 2, 2, "#0b0f0a"], [5, 9, 6, 3, "#0b0f0a"], [5, 12, 2, 1, "#0b0f0a"], [9, 12, 2, 1, "#0b0f0a"], [4, 14, 8, 2, "#46a03b"],
    ],
    eyes: [[4, 5, 3, 3], [9, 5, 3, 3]],
  },
  fox: {
    name: "Lis", creator: true, pupil: "#1b1012", eyes: [[4, 6, 2, 2], [10, 6, 2, 2]],
    rows: ["................", "..rr........rr..", "..rkr......rkr..", "..rkkr....rkkr..", "..rrrrrrrrrrrr..", "..rRRRrrrrrrrr..", "..rrrrrrrrrrrr..", "..rrrrrrrrrrrr..", "..wrrrrrrrrrrw..", "..wwwrrrrrrwww..", "...wwwwwwwwww...", "....wwwkkwww....", ".....wwwwww.....", "......wwww......", "................", "................"],
    ink: { r: "#d3261d", R: "#f2655a", k: "#1b1012", w: "#f6ece4" },
  },
  warden: {
    name: "Strażnik", creator: true, pupil: "#ffb52e", eyes: [[4, 6, 2, 2], [10, 6, 2, 2]],
    rows: ["................", "...mmmmmmmmmm...", "..mMMmmmmmMmmm..", "..smssmsssmsss..", "..ssssssssssss..", "..skkkkkkkkkks..", "..skkkkkkkkkks..", "..skkkkkkkkkks..", "..skkkkkkkkkks..", "..ssssssssssss..", "..sSSssssssSss..", "..ssdddddddsss..", "..ssssssssssss..", "...ssssssssss...", "................", "................"],
    ink: { m: "#4f7f3a", M: "#78ad58", s: "#6d7078", S: "#8f939c", d: "#44474f", k: "#17181c" },
  },
  ender: {
    name: "Enderman", creator: true, ink: "#e07bff",
    body: [
      [2, 1, 12, 13, "#17131c"], [2, 1, 12, 1, "#2c2536"], [13, 2, 1, 12, "#0b090e"], ...spots("#241e2d", [[4, 4], [8, 3], [11, 5], [5, 11], [10, 12]]),
      [3, 7, 4, 2, "#7a2fa8"], [9, 7, 4, 2, "#7a2fa8"], [5, 14, 6, 2, "#0f0c13"], ...spots("#b45cff", [[0, 3], [15, 6], [1, 12], [14, 0]]),
    ],
    eyes: [[4, 7, 2, 2], [10, 7, 2, 2]],
  },
};

export type Rank = { creator: boolean; staff: boolean };
export const botAllowed = (key: string, rank: Rank, skin: string) => {
  if (key === "mine") return rank.creator && !!skin;
  const bot = BOTS[key];
  return !!bot && !bot.given && ((!bot.creator && !bot.staff) || (!!bot.creator && rank.creator) || (!!bot.staff && rank.staff));
};

// Neighbouring pixels of one colour are one path.
function runs(rows: string[], ink: Record<string, string>) {
  const paths: Record<string, string> = {};
  rows.forEach((row, y) => { for (const run of row.matchAll(/([^.])\1*/g)) paths[run[1]] = `${paths[run[1]] ?? ""}M${run.index} ${y}h${run[0].length}v1.02h-${run[0].length}z`; });
  return Object.entries(paths).map(([key, d]) => <path key={key} d={d} fill={ink[key]} />);
}
const pixels = (rects: Rect[]) => rects.map(([x, y, w, h, fill], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={fill} />);
function pixelEyes(eyes: [number, number, number, number][], mood: Mood, ink: string): Rect[] {
  return eyes.flatMap(([x, y, w, h]): Rect[] => {
    if (mood === "win") return [[x, y, w, 1, ink], [x, y + 1, 0.8, 1, ink], [x + w - 0.8, y + 1, 0.8, 1, ink]];
    if (mood === "lose") return [[x, y + h - 1, w, 1, ink]];
    if (mood === "think") return [[x + 0.5, y - 0.5, Math.max(1, w - 0.5), h, ink]];
    return [[x, y, w, h, ink]];
  });
}

// "mine" is the head of the creator's own skin.
// "picture" is the graphic the Owner gave to an assistant.
export default function BotFace({ bot, mood = "idle", skin = "", picture = "", className = "" }: { bot: string; mood?: Mood; skin?: string; picture?: string; className?: string }) {
  if (picture.startsWith("data:video/")) return <video src={picture} autoPlay loop muted playsInline className={`tm-bot tm-bot-photo ${className}`} data-mood={mood} />;
  if (picture.startsWith("data:image/")) return <img src={picture} alt="" className={`tm-bot tm-bot-photo ${className}`} data-mood={mood} />;
  if (bot === "mine" && /^[A-Za-z0-9_]{3,16}$/.test(skin)) return <img src={`https://mc-heads.net/head/${skin}/128`} alt="" className={`tm-bot ${className}`} data-mood={mood} />;
  const look = BOTS[bot] ?? BOTS.robot;
  const pupil = "rows" in look ? look.pupil : look.ink;
  const size = "rows" in look ? look.rows.length : 16;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={`tm-pixel tm-bot ${className}`} data-mood={mood} data-bot={bot} aria-hidden="true">
      {"rows" in look ? runs(look.rows, look.ink) : pixels(look.body)}<g className={blink(mood)}>{pixels(pixelEyes(look.eyes, mood, pupil))}</g>
    </svg>
  );
}
