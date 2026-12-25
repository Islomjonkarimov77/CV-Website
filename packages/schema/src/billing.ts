import type { TemplateId } from "./resume.js";

export const PLANS = ["free", "premium"] as const;
export type Plan = (typeof PLANS)[number];

/** Narxlar (2026-12-21 da kelishilgan): premium bir martalik. */
export const PREMIUM_PRICE = {
  uzs: 15_000,
  stars: 75,
} as const;

export const FREE_LIMITS = {
  /** Bepul foydalanuvchi yarata oladigan CV soni */
  resumes: 1,
  templates: ["classic", "minimal", "student"] as TemplateId[],
  docx: false,
  ai: false,
} as const;

export function canUseTemplate(plan: Plan, templateId: TemplateId): boolean {
  return plan === "premium" || FREE_LIMITS.templates.includes(templateId);
}

export function canCreateResume(plan: Plan, existingCount: number): boolean {
  return plan === "premium" || existingCount < FREE_LIMITS.resumes;
}

export function canExportDocx(plan: Plan): boolean {
  return plan === "premium" || FREE_LIMITS.docx;
}

export function canUseAi(plan: Plan): boolean {
  return plan === "premium" || FREE_LIMITS.ai;
}
