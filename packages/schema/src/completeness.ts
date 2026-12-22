import type { ResumeContent } from "./resume.js";

export type CompletenessHint =
  | "fullName"
  | "headline"
  | "email"
  | "phone"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "languages";

export interface Completeness {
  /** 0..100 */
  score: number;
  missing: CompletenessHint[];
}

const WEIGHTS: Record<CompletenessHint, number> = {
  fullName: 15,
  headline: 10,
  email: 10,
  phone: 10,
  summary: 15,
  experience: 15,
  education: 10,
  skills: 10,
  languages: 5,
};

/** CV qanchalik to'liq ekanini hisoblaydi va nima yetishmasligini qaytaradi. */
export function computeCompleteness(content: ResumeContent): Completeness {
  const { basics, summary, sections } = content;
  const hasItems = (type: string) =>
    sections.some((s) => s.type === type && s.visible && s.items.length > 0);

  const checks: Record<CompletenessHint, boolean> = {
    fullName: basics.fullName.trim().length > 0,
    headline: basics.headline.trim().length > 0,
    email: basics.email.trim().length > 0,
    phone: basics.phone.trim().length > 0,
    summary: summary.trim().length >= 50,
    experience: hasItems("experience"),
    education: hasItems("education"),
    skills: hasItems("skills"),
    languages: hasItems("languages"),
  };

  let score = 0;
  const missing: CompletenessHint[] = [];
  for (const key of Object.keys(WEIGHTS) as CompletenessHint[]) {
    if (checks[key]) score += WEIGHTS[key];
    else missing.push(key);
  }
  return { score, missing };
}
