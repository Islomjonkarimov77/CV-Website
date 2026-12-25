"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";

export interface BillingOverview {
  plan: "free" | "premium";
  price: { uzs: number; stars: number };
  methods: { p2p: { cardNumber: string; cardHolder: string } | null; stars: boolean };
  pending: { id: string; createdAt: string } | null;
  lastRejected: { note: string | null; reviewedAt: string | null } | null;
}

export const billingKey = ["billing"] as const;

export function useBilling(enabled: boolean, poll = false) {
  return useQuery({
    queryKey: billingKey,
    queryFn: () => api<BillingOverview>("/billing"),
    enabled,
    refetchInterval: poll ? 15_000 : false,
  });
}

/** Chek rasmini 1400 px gacha kichraytirib JPEG data URL qiladi (≈150-400 KB). */
export async function receiptFileToDataUrl(file: File): Promise<string> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("unsupported");
  if (file.size > 15 * 1024 * 1024) throw new Error("too-large");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1400 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no-canvas");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  for (const q of [0.82, 0.7, 0.55, 0.4]) {
    const url = canvas.toDataURL("image/jpeg", q);
    if (url.length * 0.75 < 650_000) return url;
  }
  throw new Error("too-large");
}
