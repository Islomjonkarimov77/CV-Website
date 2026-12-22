"use client";

import {
  createEmptyResume,
  createId,
  createSection,
  resumeSchema,
  SECTION_TITLES,
  type Basics,
  type CvLocale,
  type Resume,
  type Section,
  type SectionType,
  type Theme,
} from "@cv/schema";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

type ItemOf<T extends SectionType> = Extract<Section, { type: T }>["items"][number];
type AnyItem = Section["items"][number];

/** Yangi bo'sh yozuv: har bo'lim turi uchun barcha maydonlar bilan. */
export function createItem(type: SectionType): AnyItem {
  const id = createId();
  const dated = { startDate: "", endDate: "", current: false };
  switch (type) {
    case "experience":
      return { id, position: "", company: "", location: "", ...dated, description: "" } satisfies ItemOf<"experience">;
    case "education":
      return { id, institution: "", degree: "", field: "", ...dated, description: "" } satisfies ItemOf<"education">;
    case "skills":
      return { id, name: "", level: 0 } satisfies ItemOf<"skills">;
    case "languages":
      return { id, name: "", level: "B1" } satisfies ItemOf<"languages">;
    case "certificates":
      return { id, name: "", issuer: "", date: "", url: "" } satisfies ItemOf<"certificates">;
    case "projects":
      return { id, name: "", role: "", url: "", description: "" } satisfies ItemOf<"projects">;
    case "custom":
      return { id, title: "", subtitle: "", date: "", description: "" } satisfies ItemOf<"custom">;
  }
}

function move<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = list.slice();
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item as T);
  return next;
}

export interface EditorState {
  resume: Resume;
  /** Server bilan bog'langan CV id'si (kirgan foydalanuvchi uchun), mehmonda null */
  remoteId: string | null;
  /** Serverdagi oxirgi ma'lum versiya (optimistik qulf uchun) */
  remoteVersion: number;
  /** Server bilan sinxronlangan oxirgi revision */
  syncedRevision: number;
  /** Har o'zgarishda +1: avtosaqlash va ko'rinishni yangilash uchun */
  revision: number;

  load: (resume: Resume, remote?: { id: string; version: number } | null) => void;
  markSynced: (remote: { id: string; version: number }, revision: number) => void;
  detach: () => void;
  reset: (locale: CvLocale) => void;
  setTitle: (title: string) => void;
  setLocale: (locale: CvLocale) => void;
  updateBasics: (patch: Partial<Basics>) => void;
  setSummary: (summary: string) => void;
  setTheme: (patch: Partial<Theme>) => void;

  addSection: (type: SectionType) => string;
  removeSection: (sectionId: string) => void;
  moveSection: (sectionId: string, delta: -1 | 1) => void;
  updateSection: (sectionId: string, patch: { title?: string; visible?: boolean }) => void;

  addItem: (sectionId: string) => string | null;
  updateItem: (sectionId: string, itemId: string, patch: Record<string, unknown>) => void;
  removeItem: (sectionId: string, itemId: string) => void;
  moveItem: (sectionId: string, itemId: string, delta: -1 | 1) => void;
}

function mapSection(resume: Resume, sectionId: string, fn: (s: Section) => Section): Resume {
  return {
    ...resume,
    content: { ...resume.content, sections: resume.content.sections.map((s) => (s.id === sectionId ? fn(s) : s)) },
  };
}

export const useEditorStore = create<EditorState>()(
  persist(
    (set, get) => {
      const commit = (fn: (r: Resume) => Resume) =>
        set((st) => ({ resume: fn(st.resume), revision: st.revision + 1 }));

      return {
        resume: createEmptyResume("uz"),
        remoteId: null,
        remoteVersion: 0,
        revision: 0,
        syncedRevision: 0,

        load: (resume, remote = null) =>
          set((st) => ({
            resume,
            remoteId: remote?.id ?? null,
            remoteVersion: remote?.version ?? 0,
            revision: st.revision + 1,
            syncedRevision: st.revision + 1,
          })),
        markSynced: (remote, revision) => set({ remoteId: remote.id, remoteVersion: remote.version, syncedRevision: revision }),
        detach: () => set({ remoteId: null, remoteVersion: 0 }),
        reset: (locale) =>
          set((st) => ({ resume: createEmptyResume(locale), remoteId: null, remoteVersion: 0, revision: st.revision + 1 })),
        setTitle: (title) => commit((r) => ({ ...r, title })),
        // CV tili almashganda standart bo'lim nomlari ham tarjima qilinadi (foydalanuvchi o'zgartirganlari qoladi)
        setLocale: (locale) =>
          commit((r) => ({
            ...r,
            locale,
            content: {
              ...r.content,
              sections: r.content.sections.map((s) =>
                s.title === SECTION_TITLES[r.locale][s.type] ? { ...s, title: SECTION_TITLES[locale][s.type] } : s,
              ),
            },
          })),
        updateBasics: (patch) =>
          commit((r) => ({ ...r, content: { ...r.content, basics: { ...r.content.basics, ...patch } } })),
        setSummary: (summary) => commit((r) => ({ ...r, content: { ...r.content, summary } })),
        setTheme: (patch) => commit((r) => ({ ...r, theme: { ...r.theme, ...patch } })),

        addSection: (type) => {
          const section = createSection(type, get().resume.locale);
          commit((r) => ({ ...r, content: { ...r.content, sections: [...r.content.sections, section] } }));
          return section.id;
        },
        removeSection: (sectionId) =>
          commit((r) => ({
            ...r,
            content: { ...r.content, sections: r.content.sections.filter((s) => s.id !== sectionId) },
          })),
        moveSection: (sectionId, delta) =>
          commit((r) => {
            const i = r.content.sections.findIndex((s) => s.id === sectionId);
            return { ...r, content: { ...r.content, sections: move(r.content.sections, i, i + delta) } };
          }),
        updateSection: (sectionId, patch) => commit((r) => mapSection(r, sectionId, (s) => ({ ...s, ...patch }))),

        addItem: (sectionId) => {
          const section = get().resume.content.sections.find((s) => s.id === sectionId);
          if (!section) return null;
          const item = createItem(section.type);
          commit((r) => mapSection(r, sectionId, (s) => ({ ...s, items: [...s.items, item] }) as Section));
          return item.id;
        },
        updateItem: (sectionId, itemId, patch) =>
          commit((r) =>
            mapSection(
              r,
              sectionId,
              (s) => ({ ...s, items: s.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) }) as Section,
            ),
          ),
        removeItem: (sectionId, itemId) =>
          commit((r) =>
            mapSection(r, sectionId, (s) => ({ ...s, items: s.items.filter((it) => it.id !== itemId) }) as Section),
          ),
        moveItem: (sectionId, itemId, delta) =>
          commit((r) =>
            mapSection(r, sectionId, (s) => {
              const i = s.items.findIndex((it) => it.id === itemId);
              return { ...s, items: move(s.items as AnyItem[], i, i + delta) } as Section;
            }),
          ),
      };
    },
    {
      name: "cvchi-draft",
      version: 2,
      migrate: (state) => ({ remoteVersion: 0, ...(state as object) }) as never,
      storage: createJSONStorage(() => localStorage),
      partialize: (st) => ({ resume: st.resume, remoteId: st.remoteId, remoteVersion: st.remoteVersion }),
      // Saqlangan qoralama buzilgan bo'lsa (eski versiya, qo'lda o'zgartirilgan) bo'sh CV bilan boshlaymiz
      merge: (persisted, current) => {
        const p = persisted as Partial<EditorState> | undefined;
        const parsed = resumeSchema.safeParse(p?.resume);
        return parsed.success ? { ...current, resume: parsed.data, remoteId: p?.remoteId ?? null } : current;
      },
    },
  ),
);
