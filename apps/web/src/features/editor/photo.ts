"use client";

import { MAX_PHOTO_DATA_URL_LENGTH } from "@cv/schema";

/**
 * Rasmni kvadrat qilib qirqadi, 400 px gacha kichraytiradi va JPEG data URL qaytaradi.
 * Natija CV ichida saqlanadi, shuning uchun hajmi cheklangan.
 */
export async function photoFileToDataUrl(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("unsupported");
  if (file.size > 10 * 1024 * 1024) throw new Error("too-large");
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(400, side);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-canvas");
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  bitmap.close();
  // Qayta siqib, chegaraga sig'dirish (EXIF/GPS ma'lumotlari canvas orqali o'chadi)
  for (const quality of [0.85, 0.75, 0.6, 0.45]) {
    const url = canvas.toDataURL("image/jpeg", quality);
    if (url.length <= MAX_PHOTO_DATA_URL_LENGTH) return url;
  }
  throw new Error("too-large");
}
