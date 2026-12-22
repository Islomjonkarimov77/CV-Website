import type { Resume, Section } from "@cv/schema";
import { formatMonth, formatRange, type TemplateLabels } from "./labels.js";

/** Har xil bo'lim yozuvlarini shablonlar uchun yagona ko'rinishga keltiradi. */
export interface Entry {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  location: string;
  description: string;
  url: string;
}

export interface Chip {
  id: string;
  label: string;
  detail: string;
  /** 0..5, 0 = ko'rsatilmaydi */
  level: number;
}

export type NormalizedSection =
  | { id: string; title: string; kind: "entries"; entries: Entry[] }
  | { id: string; title: string; kind: "chips"; chips: Chip[] };

const empty = { subtitle: "", date: "", location: "", description: "", url: "" };

export function normalizeSection(section: Section, labels: TemplateLabels): NormalizedSection {
  const base = { id: section.id, title: section.title };
  switch (section.type) {
    case "experience":
      return {
        ...base,
        kind: "entries",
        entries: section.items.map((i) => ({
          ...empty,
          id: i.id,
          title: i.position,
          subtitle: i.company,
          date: formatRange(i.startDate, i.endDate, i.current, labels),
          location: i.location,
          description: i.description,
        })),
      };
    case "education":
      return {
        ...base,
        kind: "entries",
        entries: section.items.map((i) => ({
          ...empty,
          id: i.id,
          title: i.institution,
          subtitle: [i.degree, i.field].filter(Boolean).join(", "),
          date: formatRange(i.startDate, i.endDate, i.current, labels),
          description: i.description,
        })),
      };
    case "certificates":
      return {
        ...base,
        kind: "entries",
        entries: section.items.map((i) => ({
          ...empty,
          id: i.id,
          title: i.name,
          subtitle: i.issuer,
          date: formatMonth(i.date, labels),
          url: i.url,
        })),
      };
    case "projects":
      return {
        ...base,
        kind: "entries",
        entries: section.items.map((i) => ({
          ...empty,
          id: i.id,
          title: i.name,
          subtitle: i.role,
          description: i.description,
          url: i.url,
        })),
      };
    case "custom":
      return {
        ...base,
        kind: "entries",
        entries: section.items.map((i) => ({
          ...empty,
          id: i.id,
          title: i.title,
          subtitle: i.subtitle,
          date: i.date,
          description: i.description,
        })),
      };
    case "skills":
      return {
        ...base,
        kind: "chips",
        chips: section.items.map((i) => ({ id: i.id, label: i.name, detail: "", level: i.level })),
      };
    case "languages":
      return {
        ...base,
        kind: "chips",
        chips: section.items.map((i) => ({
          id: i.id,
          label: i.name,
          detail: labels.languageLevels[i.level],
          level: 0,
        })),
      };
  }
}

/** Ko'rinadigan va bo'sh bo'lmagan bo'limlar, tartib saqlanadi. */
export function visibleSections(resume: Resume, labels: TemplateLabels): NormalizedSection[] {
  return resume.content.sections
    .filter((s) => s.visible && s.items.length > 0)
    .map((s) => normalizeSection(s, labels))
    .map((s) =>
      s.kind === "entries"
        ? { ...s, entries: s.entries.filter((e) => e.title || e.subtitle || e.description) }
        : { ...s, chips: s.chips.filter((c) => c.label) },
    )
    .filter((s) => (s.kind === "entries" ? s.entries.length > 0 : s.chips.length > 0));
}

export function contactItems(resume: Resume): string[] {
  const b = resume.content.basics;
  return [b.email, b.phone, b.location, ...b.links.map((l) => l.url.replace(/^https?:\/\//, ""))].filter(
    (x): x is string => Boolean(x && x.trim()),
  );
}
