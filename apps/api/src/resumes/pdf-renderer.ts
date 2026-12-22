import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { Resume } from "@cv/schema";
import { registerFonts, ResumeDocument } from "@cv/templates";
import { renderToBuffer } from "@react-pdf/renderer";
import { createElement } from "react";

// @cv/templates/dist/index.js -> @cv/templates/fonts
const fontsDir = join(dirname(fileURLToPath(import.meta.resolve("@cv/templates"))), "..", "fonts");
registerFonts((file) => join(fontsDir, file));

/** Brauzerdagi ko'rinish bilan aynan bir xil shablon komponentidan PDF. */
export function renderPdf(resume: Resume): Promise<Buffer> {
  return renderToBuffer(createElement(ResumeDocument, { resume }) as Parameters<typeof renderToBuffer>[0]);
}
