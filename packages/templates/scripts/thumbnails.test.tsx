/**
 * Shablonlar galereyasi uchun rasmlar: `pnpm --filter @cv/templates thumbs`.
 * Har shablon namuna CV bilan chiziladi va apps/web/public/templates/<id>.jpg ga yoziladi (pdftoppm kerak).
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToBuffer } from "@react-pdf/renderer";
import { TEMPLATE_IDS } from "@cv/schema";
import { it } from "vitest";
import { registerFonts, ResumeDocument } from "../src/index.js";
import { sampleResume } from "../src/sample.js";

const fontsDir = fileURLToPath(new URL("../fonts/", import.meta.url));
const outDir = fileURLToPath(new URL("../../../apps/web/public/templates/", import.meta.url));
registerFonts((file) => join(fontsDir, file));

it("renders a JPG preview for every template", async () => {
  const tmp = mkdtempSync(join(tmpdir(), "cv-thumbs-"));
  for (const id of TEMPLATE_IDS) {
    const resume = sampleResume();
    resume.theme.templateId = id;
    const pdf = join(tmp, `${id}.pdf`);
    writeFileSync(pdf, await renderToBuffer(<ResumeDocument resume={resume} />));
    execFileSync("pdftoppm", ["-jpeg", "-jpegopt", "quality=82", "-r", "100", "-f", "1", "-l", "1", "-singlefile", pdf, join(outDir, id)]);
  }
}, 120_000);
