"use client";

import type { Resume } from "@cv/schema";
import { createElement } from "react";

/**
 * CV'ni brauzerda PDF'ga aylantiradi. Og'ir kutubxonalar faqat kerak bo'lganda yuklanadi,
 * shuning uchun landing va boshqa sahifalar tez qoladi.
 */
export async function renderResumePdf(resume: Resume): Promise<Blob> {
  const [{ pdf }, templates] = await Promise.all([import("@react-pdf/renderer"), import("@cv/templates")]);
  templates.registerFonts((file) => `/fonts/${file}`);
  return pdf(createElement(templates.ResumeDocument, { resume }) as Parameters<typeof pdf>[0]).toBlob();
}

type PdfJs = typeof import("pdfjs-dist");
let pdfjsPromise: Promise<PdfJs> | null = null;
export function loadPdfJs(): Promise<PdfJs> {
  pdfjsPromise ??= import("pdfjs-dist").then((m) => {
    m.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    return m;
  });
  return pdfjsPromise;
}

/**
 * PDF'ni bitta PNG rasmga aylantiradi (sahifalar ustma-ust). Telegram'da yuborish uchun qulay.
 * Kenglik ~1650px (A4 uchun ~200 DPI), o'qish uchun yetarli va fayl hajmi kichik.
 */
export async function pdfToPng(pdfBlob: Blob, targetWidth = 1650): Promise<Blob> {
  const pdfjs = await loadPdfJs();
  const task = pdfjs.getDocument({ data: new Uint8Array(await pdfBlob.arrayBuffer()) });
  try {
    const doc = await task.promise;
    const pages: HTMLCanvasElement[] = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i);
      const base = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: targetWidth / base.width });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      pages.push(canvas);
    }
    const gap = pages.length > 1 ? 24 : 0;
    const out = document.createElement("canvas");
    out.width = Math.max(...pages.map((c) => c.width));
    out.height = pages.reduce((h, c) => h + c.height, 0) + gap * (pages.length - 1);
    const ctx = out.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    ctx.fillStyle = "#E5E7EB";
    ctx.fillRect(0, 0, out.width, out.height);
    let y = 0;
    for (const c of pages) {
      ctx.drawImage(c, 0, y);
      y += c.height + gap;
    }
    return await new Promise<Blob>((resolve, reject) =>
      out.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG encode failed"))), "image/png"),
    );
  } finally {
    await task.destroy();
  }
}

export function resumeFileName(resume: Resume, ext: "pdf" | "docx" | "png"): string {
  const base = (resume.content.basics.fullName || resume.title || "CV")
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}]+/gu, "_")
    .replace(/^_+|_+$/g, "");
  return `${base || "CV"}_CV.${ext}`;
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
