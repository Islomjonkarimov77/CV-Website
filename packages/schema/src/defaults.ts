import {
  RESUME_SCHEMA_VERSION,
  type CvLocale,
  type Resume,
  type Section,
  type SectionType,
  type Theme,
} from "./resume.js";

export const SECTION_TITLES: Record<CvLocale, Record<SectionType, string>> = {
  uz: {
    experience: "Ish tajribasi",
    education: "Ta'lim",
    skills: "Ko'nikmalar",
    languages: "Tillar",
    certificates: "Sertifikatlar",
    projects: "Loyihalar",
    custom: "Qo'shimcha",
  },
  ru: {
    experience: "Опыт работы",
    education: "Образование",
    skills: "Навыки",
    languages: "Языки",
    certificates: "Сертификаты",
    projects: "Проекты",
    custom: "Дополнительно",
  },
  en: {
    experience: "Experience",
    education: "Education",
    skills: "Skills",
    languages: "Languages",
    certificates: "Certificates",
    projects: "Projects",
    custom: "Additional",
  },
};

export const DEFAULT_THEME: Theme = {
  templateId: "classic",
  color: "#1E40AF",
  font: "inter",
  paper: "A4",
};

export function createId(): string {
  return globalThis.crypto.randomUUID();
}

export function createSection(type: SectionType, locale: CvLocale): Section {
  return {
    id: createId(),
    type,
    title: SECTION_TITLES[locale][type],
    visible: true,
    items: [],
  } as Section;
}

const DEFAULT_SECTIONS: SectionType[] = ["experience", "education", "skills", "languages"];

export function createEmptyResume(locale: CvLocale = "uz", title = "Mening CV'im"): Resume {
  return {
    title,
    locale,
    theme: { ...DEFAULT_THEME },
    content: {
      schemaVersion: RESUME_SCHEMA_VERSION,
      basics: {
        fullName: "",
        headline: "",
        email: "",
        phone: "",
        location: "",
        photoUrl: "",
        links: [],
      },
      summary: "",
      sections: DEFAULT_SECTIONS.map((t) => createSection(t, locale)),
    },
  };
}
