// Checks that a file really is a Minecraft schematic: it is unpacked and read here
// in the browser, block by block. The name of a file proves nothing. Every file of
// the open library is checked twice: before it is sent and before it is saved.
export const SCHEM_TYPES = ["schem", "schematic", "litematic", "lit", "mcworld", "mcstructure", "nbt"];
export type Scan = { ok: boolean; looks: "trap" | "other"; size?: string; why?: string };

const LIMIT = 80 * 1024 * 1024;
const TRAP = /tnt|piston|redstone|observer|repeater|comparator|pointed_dripstone|lava|water|trapdoor|tripwire|pressure_plate|dispenser|dropper|cobweb|web$|sand$|gravel|anvil|sculk|target|sticky|slime|honey|powder_snow|respawn_anchor|crystal|end_portal|bubble|soul_sand|magma|cactus|rail|hopper|lever|button|fence_gate|obsidian/;
// Old .schematic files keep numbers in place of names.
const OLD_TRAP = new Set([8, 9, 10, 11, 12, 13, 23, 27, 28, 29, 30, 33, 34, 46, 49, 55, 66, 69, 70, 72, 75, 76, 77, 81, 88, 93, 94, 96, 107, 131, 132, 145, 147, 148, 149, 150, 151, 152, 154, 157, 158, 165, 167, 213, 218]);

type Nbt = number | bigint | string | Uint8Array | Nbt[] | { [key: string]: Nbt } | { length: number };

async function unpack(bytes: Uint8Array<ArrayBuffer>) {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const reader = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip")).getReader();
  const parts: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.length;
    // A tiny file that grows without end is an attack, not a building.
    if (total > LIMIT) { await reader.cancel(); throw new Error("big"); }
    parts.push(value);
  }
  const out = new Uint8Array(total);
  let at = 0;
  for (const part of parts) { out.set(part, at); at += part.length; }
  return out;
}

function parse(bytes: Uint8Array, little: boolean) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const words = new TextDecoder();
  let at = 0, tags = 0;
  const step = (n: number) => { if (n < 0 || at + n > bytes.length) throw new Error("end"); const from = at; at += n; return from; };
  const int = () => view.getInt32(step(4), little);
  const text = () => { const n = view.getUint16(step(2), little); const from = step(n); return words.decode(bytes.subarray(from, from + n)); };
  function read(type: number, depth: number): Nbt {
    if (depth > 64 || ++tags > 4000000) throw new Error("deep");
    switch (type) {
      case 1: return view.getInt8(step(1));
      case 2: return view.getInt16(step(2), little);
      case 3: return int();
      case 4: return view.getBigInt64(step(8), little);
      case 5: return view.getFloat32(step(4), little);
      case 6: return view.getFloat64(step(8), little);
      case 7: { const n = int(); const from = step(n); return bytes.subarray(from, from + n); }
      case 8: return text();
      case 9: { const kind = view.getUint8(step(1)); const n = int(); if (n < 0 || n > bytes.length) throw new Error("list"); const list: Nbt[] = []; for (let i = 0; i < n; i++) { const item = read(kind, depth + 1); if (list.length < 20000) list.push(item); } return list; }
      case 10: { const box: { [key: string]: Nbt } = Object.create(null); for (;;) { const kind = view.getUint8(step(1)); if (!kind) return box; const name = text(); box[name] = read(kind, depth + 1); } }
      case 11: { const n = int(); step(n * 4); return { length: n }; }
      case 12: { const n = int(); step(n * 8); return { length: n }; }
      default: throw new Error("type");
    }
  }
  if (view.getUint8(step(1)) !== 10) throw new Error("root");
  text();
  return read(10, 0) as { [key: string]: Nbt };
}

const box = (value: Nbt | undefined) => (value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Uint8Array) ? value as { [key: string]: Nbt } : undefined);
const names = (value: Nbt | undefined) => (Array.isArray(value) ? value.flatMap((item) => { const name = box(item)?.Name ?? box(item)?.name; return typeof name === "string" ? [name] : []; }) : []);
const count = (value: Nbt | undefined) => Math.abs(typeof value === "number" ? value : 0);

function zipNames(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) return [];
  const list: string[] = [];
  for (let at = view.getUint32(end + 16, true), left = view.getUint16(end + 10, true); left > 0 && at + 46 <= bytes.length && view.getUint32(at, true) === 0x02014b50; left--) {
    const n = view.getUint16(at + 28, true);
    list.push(new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + n)));
    at += 46 + n + view.getUint16(at + 30, true) + view.getUint16(at + 32, true);
  }
  return list;
}

const BAD: Scan = { ok: false, looks: "other", why: "To nie jest prawdziwy plik schematu." };

export async function scanSchematic(file: Blob, name: string): Promise<Scan> {
  const type = name.split(".").pop()?.toLowerCase() ?? "";
  if (!SCHEM_TYPES.includes(type)) return { ...BAD, why: "Dozwolone są tylko pliki schematów." };
  if (file.size < 40 || file.size > 10 * 1024 * 1024) return { ...BAD, why: "Plik schematu może mieć najwyżej 10 MB." };
  try {
    const raw = new Uint8Array(await file.arrayBuffer());
    if (type === "mcworld") {
      const list = zipNames(raw);
      const good = list.some((path) => /(^|\/)level\.dat$/i.test(path)) && list.some((path) => /(^|\/)(db|region)\//i.test(path));
      if (!good || list.some((path) => /\.(exe|dll|bat|cmd|ps1|js|vbs|jar|scr|msi|com|lnk|apk|sh|hta)$/i.test(path) || path.includes("..") || /^([a-z]:|\/)/i.test(path))) return BAD;
      // The blocks of a whole world are not read, so a person looks at it.
      return { ok: true, looks: "other", size: "mcworld" };
    }
    const root = parse(await unpack(raw), type === "mcstructure");
    let blocks: string[] = [], size = [0, 0, 0], old = false;
    if (type === "schem") {
      const s = box(root.Schematic) ?? root;
      size = [count(s.Width), count(s.Height), count(s.Length)];
      blocks = Object.keys(box(s.Palette) ?? box(box(s.Blocks)?.Palette) ?? {});
      if (!(s.BlockData instanceof Uint8Array) && !(box(s.Blocks)?.Data instanceof Uint8Array)) return BAD;
    } else if (type === "schematic") {
      size = [count(root.Width), count(root.Height), count(root.Length)];
      if (!(root.Blocks instanceof Uint8Array) || root.Blocks.length !== size[0] * size[1] * size[2]) return BAD;
      const found = new Set(root.Blocks);
      blocks = [...found].filter((id) => id).map(String);
      old = [...found].some((id) => OLD_TRAP.has(id));
    } else if (type === "litematic" || type === "lit") {
      const regions = Object.values(box(root.Regions) ?? {}).map(box).filter((region) => region !== undefined);
      blocks = regions.flatMap((region) => names(region.BlockStatePalette));
      const around = box(box(root.Metadata)?.EnclosingSize) ?? box(regions[0]?.Size) ?? {};
      size = [count(around.x), count(around.y), count(around.z)];
      if (!regions.some((region) => region.BlockStates)) return BAD;
    } else {
      const s = box(root.structure) ?? root;
      const list = root.size;
      size = (Array.isArray(list) ? list : []).map((n) => count(n));
      const palettes = root.palettes;
      blocks = type === "nbt" ? names(root.palette ?? (Array.isArray(palettes) ? palettes[0] : undefined)) : names(box(box(s.palette)?.default)?.block_palette);
    }
    const solid = blocks.filter((block) => !/^(minecraft:)?(cave_|void_)?air($|\[)/.test(block));
    if (!solid.length || size.length !== 3 || size.some((n) => !n)) return BAD;
    return { ok: true, looks: old || solid.some((block) => TRAP.test(block.split("[")[0])) ? "trap" : "other", size: size.join(" × ") };
  } catch { return BAD; }
}

export async function fileHash(file: Blob) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("");
}
