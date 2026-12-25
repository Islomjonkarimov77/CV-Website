import { z } from "zod";

export const RESUME_SCHEMA_VERSION = 1;

/** "YYYY-MM" yoki bo'sh satr (sana kiritilmagan). */
export const monthSchema = z
  .string()
  .regex(/^(\d{4}-(0[1-9]|1[0-2]))?$/, "Sana YYYY-MM formatida bo'lishi kerak");

const id = z.string().min(1).max(64);
const shortText = z.string().trim().max(120);
const longText = z.string().max(3000);

export const MAX_PHOTO_DATA_URL_LENGTH = 200_000;

export const photoDataUrlSchema = z
  .string()
  .max(MAX_PHOTO_DATA_URL_LENGTH, "Rasm juda katta")
  .regex(/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/]+={0,2}$/, "Rasm JPEG yoki PNG bo'lishi kerak");

export const linkSchema = z.object({
  id,
  label: shortText,
  url: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]),
});

export const basicsSchema = z.object({
  fullName: shortText,
  headline: shortText,
  email: z.union([z.literal(""), z.email().max(120)]),
  phone: z.string().trim().max(40),
  location: shortText,
  /** Rasm CV ichida saqlanadi: kichraytirilgan JPEG/PNG data URL (≈150 KB gacha). */
  photo: z.union([z.literal(""), photoDataUrlSchema]),
  links: z.array(linkSchema).max(10),
});

const dated = {
  startDate: monthSchema,
  endDate: monthSchema,
  current: z.boolean(),
};

export const experienceItemSchema = z.object({
  id,
  position: shortText,
  company: shortText,
  location: shortText,
  ...dated,
  description: longText,
});

export const educationItemSchema = z.object({
  id,
  institution: shortText,
  degree: shortText,
  field: shortText,
  ...dated,
  description: longText,
});

export const skillItemSchema = z.object({
  id,
  name: shortText,
  /** 0 = darajasiz, 1..5 = daraja */
  level: z.number().int().min(0).max(5),
});

export const LANGUAGE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "native"] as const;
export const languageItemSchema = z.object({
  id,
  name: shortText,
  level: z.enum(LANGUAGE_LEVELS),
});

export const certificateItemSchema = z.object({
  id,
  name: shortText,
  issuer: shortText,
  date: monthSchema,
  url: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]),
});

export const projectItemSchema = z.object({
  id,
  name: shortText,
  role: shortText,
  url: z.union([z.literal(""), z.url({ protocol: /^https?$/ }).max(500)]),
  description: longText,
});

export const customItemSchema = z.object({
  id,
  title: shortText,
  subtitle: shortText,
  date: shortText,
  description: longText,
});

const sectionBase = {
  id,
  title: shortText,
  visible: z.boolean(),
};

export const sectionSchema = z.discriminatedUnion("type", [
  z.object({ ...sectionBase, type: z.literal("experience"), items: z.array(experienceItemSchema).max(30) }),
  z.object({ ...sectionBase, type: z.literal("education"), items: z.array(educationItemSchema).max(20) }),
  z.object({ ...sectionBase, type: z.literal("skills"), items: z.array(skillItemSchema).max(60) }),
  z.object({ ...sectionBase, type: z.literal("languages"), items: z.array(languageItemSchema).max(20) }),
  z.object({ ...sectionBase, type: z.literal("certificates"), items: z.array(certificateItemSchema).max(30) }),
  z.object({ ...sectionBase, type: z.literal("projects"), items: z.array(projectItemSchema).max(30) }),
  z.object({ ...sectionBase, type: z.literal("custom"), items: z.array(customItemSchema).max(30) }),
]);

export const SECTION_TYPES = [
  "experience",
  "education",
  "skills",
  "languages",
  "certificates",
  "projects",
  "custom",
] as const;

export const resumeContentSchema = z.object({
  schemaVersion: z.literal(RESUME_SCHEMA_VERSION),
  basics: basicsSchema,
  summary: longText,
  sections: z.array(sectionSchema).max(15),
});

export const TEMPLATE_IDS = ["classic", "minimal", "student", "modern", "creative", "executive", "compact", "timeline"] as const;
export const FONT_IDS = ["inter", "roboto", "merriweather"] as const;
export const PAPER_SIZES = ["A4", "LETTER"] as const;

export const themeSchema = z.object({
  templateId: z.enum(TEMPLATE_IDS),
  /** #RRGGBB */
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  font: z.enum(FONT_IDS),
  paper: z.enum(PAPER_SIZES),
});

export const CV_LOCALES = ["uz", "ru", "en"] as const;

export const resumeSchema = z.object({
  title: shortText.min(1),
  locale: z.enum(CV_LOCALES),
  theme: themeSchema,
  content: resumeContentSchema,
});

export type Link = z.infer<typeof linkSchema>;
export type Basics = z.infer<typeof basicsSchema>;
export type ExperienceItem = z.infer<typeof experienceItemSchema>;
export type EducationItem = z.infer<typeof educationItemSchema>;
export type SkillItem = z.infer<typeof skillItemSchema>;
export type LanguageItem = z.infer<typeof languageItemSchema>;
export type CertificateItem = z.infer<typeof certificateItemSchema>;
export type ProjectItem = z.infer<typeof projectItemSchema>;
export type CustomItem = z.infer<typeof customItemSchema>;
export type Section = z.infer<typeof sectionSchema>;
export type SectionType = Section["type"];
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;
export type ResumeContent = z.infer<typeof resumeContentSchema>;
export type Theme = z.infer<typeof themeSchema>;
export type TemplateId = (typeof TEMPLATE_IDS)[number];
export type CvLocale = (typeof CV_LOCALES)[number];
export type Resume = z.infer<typeof resumeSchema>;
