import { createClient } from "./supabase/client";

// Armour and totem pictures that the Owner loads from their own copy of the game.
// Without them the site shows its own drawings.
export const GAME_FILES: Record<string, RegExp> = {
  diamond: /(equipment\/humanoid\/diamond|(^|\/)diamond_layer_1)\.png$/,
  diamond_legs: /(equipment\/humanoid_leggings\/diamond|(^|\/)diamond_layer_2)\.png$/,
  netherite: /(equipment\/humanoid\/netherite|(^|\/)netherite_layer_1)\.png$/,
  netherite_legs: /(equipment\/humanoid_leggings\/netherite|(^|\/)netherite_layer_2)\.png$/,
  totem: /(^|\/)(totem_of_undying|items\/totem)\.png$/,
};
export type GameTextures = Record<string, HTMLImageElement>;

let loading: Promise<GameTextures> | null = null;
export const loadGameTextures = () => (loading ??= (async () => {
  const { data } = await createClient().from("tm_game_textures").select("key,data");
  const pairs = await Promise.all(((data ?? []) as { key: string; data: string }[]).map(async (row) => {
    const image = new Image();
    image.src = row.data;
    await image.decode();
    return [row.key, image] as const;
  }));
  return Object.fromEntries(pairs);
})().catch(() => ({})));

export const readFile = (file: Blob) => new Promise<string>((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done(String(reader.result));
  reader.onerror = () => fail(reader.error);
  reader.readAsDataURL(file);
});

// A game file (.jar) and a texture pack are both ZIP files. Only the few needed
// pictures are unpacked, here in the browser; the rest is never sent anywhere.
async function unzip(file: File) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer);
  let end = bytes.length - 22;
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--;
  if (end < 0) throw new Error("not a zip");
  const found: Record<string, Blob> = {};
  let at = view.getUint32(end + 16, true);
  for (let left = view.getUint16(end + 10, true); left > 0 && view.getUint32(at, true) === 0x02014b50; left--) {
    const [size, name, extra, comment, start] = [view.getUint32(at + 20, true), view.getUint16(at + 28, true), view.getUint16(at + 30, true), view.getUint16(at + 32, true), view.getUint32(at + 42, true)];
    const path = new TextDecoder().decode(bytes.subarray(at + 46, at + 46 + name));
    const key = Object.keys(GAME_FILES).find((k) => GAME_FILES[k].test(path));
    if (key && !found[key]) {
      const from = start + 30 + view.getUint16(start + 26, true) + view.getUint16(start + 28, true);
      const packed = new Blob([bytes.slice(from, from + size)]);
      const plain = view.getUint16(at + 10, true) === 8 ? await new Response(packed.stream().pipeThrough(new DecompressionStream("deflate-raw"))).blob() : packed;
      found[key] = new Blob([plain], { type: "image/png" });
    }
    at += 46 + name + extra + comment;
  }
  return found;
}

export async function findGameTextures(files: File[]) {
  const found: Record<string, Blob> = {};
  for (const file of files) {
    if (/\.(jar|zip)$/i.test(file.name)) Object.assign(found, await unzip(file));
    const key = Object.keys(GAME_FILES).find((k) => GAME_FILES[k].test(file.name));
    if (key) found[key] = new Blob([file], { type: "image/png" });
  }
  return Promise.all(Object.entries(found).map(async ([key, blob]) => ({ key, data: await readFile(blob) })));
}
