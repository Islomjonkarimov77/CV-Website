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

export function resumeFileName(resume: Resume, ext: "pdf" | "docx"): string {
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
