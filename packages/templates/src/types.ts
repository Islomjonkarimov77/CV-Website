import type { Resume } from "@cv/schema";
import type { TemplateLabels } from "./labels.js";

export interface TemplateProps {
  resume: Resume;
  labels: TemplateLabels;
  fontFamily: string;
  pageSize: "A4" | "LETTER";
}
