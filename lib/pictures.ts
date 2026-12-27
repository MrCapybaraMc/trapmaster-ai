import type { createClient } from "./supabase/client";
import { readFile } from "./gameTextures";

// Pictures are cut to a square and made small enough to live next to the assistant.
export async function shrink(file: Blob, limit = 250000) {
  const image = await createImageBitmap(file);
  const side = Math.min(image.width, image.height);
  for (const size of [320, 224, 160, 112]) {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const context = canvas.getContext("2d")!;
    // Pixel art stays sharp, photographs stay smooth.
    context.imageSmoothingEnabled = side > size;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, (image.width - side) / 2, (image.height - side) / 6, side, side, 0, 0, size, size);
    const data = canvas.toDataURL("image/webp", 0.9);
    if (data.length <= limit) return data;
  }
  throw new Error("too large");
}

// A GIF or a film keeps moving, so it is taken as it is.
export async function pickPicture(file: File) {
  if (!/^(image\/gif|video\/(mp4|webm))$/.test(file.type)) return shrink(file);
  if (file.size > 2000000) throw new Error("GIF albo film może mieć najwyżej 2 MB.");
  return readFile(file);
}

export function toBlob(data: string) {
  const [head, body] = data.split(",");
  return new Blob([Uint8Array.from(atob(body), (c) => c.charCodeAt(0))], { type: head.slice(5).split(";")[0] });
}

// Puts a picture on the account: into the person's own folder, then on the profile.
export async function wearPicture(db: ReturnType<typeof createClient>, userId: string, kind: "avatar" | "banner", picture: Blob) {
  const target = `${userId}/${kind}.${picture.type.split("/")[1]}`;
  const { error } = await db.storage.from("avatars").upload(target, picture, { upsert: true, contentType: picture.type });
  if (error) throw new Error(error.message);
  const url = `${db.storage.from("avatars").getPublicUrl(target).data.publicUrl}?v=${Date.now()}`;
  const { error: saveError } = await db.from("profiles").update(kind === "avatar" ? { avatar_url: url } : { banner_url: url }).eq("user_id", userId);
  if (saveError) throw new Error(saveError.message);
  return url;
}
