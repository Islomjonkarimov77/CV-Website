import { Document } from "@react-pdf/renderer";
import type { Resume, TemplateId } from "@cv/schema";
import type { ComponentType } from "react";
import { FONT_FAMILIES } from "./fonts.js";
import { LABELS } from "./labels.js";
import { ClassicTemplate } from "./templates/classic.js";
import { CreativeTemplate } from "./templates/creative.js";
import { MinimalTemplate } from "./templates/minimal.js";
import { ModernTemplate } from "./templates/modern.js";
import { CompactTemplate } from "./templates/compact.js";
import { ExecutiveTemplate } from "./templates/executive.js";
import { StudentTemplate } from "./templates/student.js";
import { TimelineTemplate } from "./templates/timeline.js";
import type { TemplateProps } from "./types.js";

export { registerFonts, FONT_FAMILIES, FONT_FILE_NAMES } from "./fonts.js";
export { LABELS, formatMonth, formatRange, splitDescription } from "./labels.js";
export { visibleSections, contactItems, normalizeSection } from "./normalize.js";
export type { TemplateProps } from "./types.js";

export const TEMPLATES: Record<TemplateId, ComponentType<TemplateProps>> = {
  classic: ClassicTemplate,
  minimal: MinimalTemplate,
  modern: ModernTemplate,
  creative: CreativeTemplate,
  student: StudentTemplate,
  executive: ExecutiveTemplate,
  compact: CompactTemplate,
  timeline: TimelineTemplate,
};

/** Shablonlar katalogi: UI'da tanlash uchun. `photo` — rasm joyi bormi. */
export const TEMPLATE_META: Record<TemplateId, { photo: boolean; columns: 1 | 2 }> = {
  classic: { photo: true, columns: 1 },
  minimal: { photo: false, columns: 1 },
  modern: { photo: true, columns: 2 },
  creative: { photo: true, columns: 1 },
  student: { photo: false, columns: 1 },
  executive: { photo: true, columns: 1 },
  compact: { photo: true, columns: 2 },
  timeline: { photo: true, columns: 1 },
};

/** Butun CV hujjati: brauzerdagi ko'rinish ham, serverdagi PDF ham shu komponentdan chiziladi. */
export function ResumeDocument({ resume }: { resume: Resume }) {
  const Template = TEMPLATES[resume.theme.templateId] ?? ClassicTemplate;
  const labels = LABELS[resume.locale];
  return (
    <Document
      title={resume.content.basics.fullName || resume.title}
      author={resume.content.basics.fullName}
      subject={resume.content.basics.headline}
      creator="CVchi"
      producer="CVchi"
      language={resume.locale}
    >
      <Template
        resume={resume}
        labels={labels}
        fontFamily={FONT_FAMILIES[resume.theme.font]}
        pageSize={resume.theme.paper}
      />
    </Document>
  );
}
