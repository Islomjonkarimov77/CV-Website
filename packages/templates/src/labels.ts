import type { CvLocale, LanguageItem } from "@cv/schema";

export interface TemplateLabels {
  present: string;
  summary: string;
  contact: string;
  months: readonly string[];
  languageLevels: Record<LanguageItem["level"], string>;
}

export const LABELS: Record<CvLocale, TemplateLabels> = {
  uz: {
    present: "hozirgacha",
    summary: "Men haqimda",
    contact: "Aloqa",
    months: ["Yan", "Fev", "Mar", "Apr", "May", "Iyun", "Iyul", "Avg", "Sen", "Okt", "Noy", "Dek"],
    languageLevels: {
      A1: "Boshlang'ich (A1)",
      A2: "Boshlang'ich (A2)",
      B1: "O'rta (B1)",
      B2: "O'rtadan yuqori (B2)",
      C1: "Yuqori (C1)",
      C2: "Mukammal (C2)",
      native: "Ona tili",
    },
  },
  ru: {
    present: "по настоящее время",
    summary: "О себе",
    contact: "Контакты",
    months: ["янв", "фев", "мар", "апр", "май", "июн", "июл", "авг", "сен", "окт", "ноя", "дек"],
    languageLevels: {
      A1: "Начальный (A1)",
      A2: "Элементарный (A2)",
      B1: "Средний (B1)",
      B2: "Выше среднего (B2)",
      C1: "Продвинутый (C1)",
      C2: "Свободный (C2)",
      native: "Родной",
    },
  },
  en: {
    present: "Present",
    summary: "Profile",
    contact: "Contact",
    months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    languageLevels: {
      A1: "Beginner (A1)",
      A2: "Elementary (A2)",
      B1: "Intermediate (B1)",
      B2: "Upper intermediate (B2)",
      C1: "Advanced (C1)",
      C2: "Proficient (C2)",
      native: "Native",
    },
  },
};

/** "2024-03" -> "Mar 2024" (CV tiliga qarab). Bo'sh satr -> "". */
export function formatMonth(value: string, labels: TemplateLabels): string {
  if (!value) return "";
  const [year, month] = value.split("-");
  const name = labels.months[Number(month) - 1];
  return name ? `${name} ${year}` : (year ?? "");
}

export function formatRange(
  start: string,
  end: string,
  current: boolean,
  labels: TemplateLabels,
): string {
  const from = formatMonth(start, labels);
  const to = current ? labels.present : formatMonth(end, labels);
  if (from && to) return `${from} – ${to}`;
  return from || to;
}

/** Tavsif matnini qatorlarga ajratadi; "-", "•", "*" bilan boshlangan qatorlar ro'yxat bo'ladi. */
export function splitDescription(text: string): { bullets: string[]; paragraphs: string[] } {
  const bullets: string[] = [];
  const paragraphs: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const m = /^[-•*]\s*(.+)$/.exec(line);
    if (m?.[1]) bullets.push(m[1]);
    else paragraphs.push(line);
  }
  return { bullets, paragraphs };
}
