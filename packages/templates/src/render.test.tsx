import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { renderToBuffer } from "@react-pdf/renderer";
import { resumeSchema, TEMPLATE_IDS } from "@cv/schema";
import { describe, expect, it } from "vitest";
import { registerFonts, ResumeDocument } from "./index.js";
import { formatRange, LABELS, splitDescription } from "./labels.js";
import { sampleResume } from "./sample.js";

const fontsDir = fileURLToPath(new URL("../fonts/", import.meta.url));
registerFonts((file) => join(fontsDir, file));

function pdfText(buf: Buffer): string | null {
  try {
    const dir = mkdtempSync(join(tmpdir(), "cv-"));
    const file = join(dir, "cv.pdf");
    writeFileSync(file, buf);
    return execFileSync("pdftotext", ["-layout", file, "-"]).toString();
  } catch {
    return null; // pdftotext o'rnatilmagan muhit
  }
}

describe("labels", () => {
  it("formats ranges per locale", () => {
    expect(formatRange("2023-02", "", true, LABELS.uz)).toBe("Fev 2023 – hozirgacha");
    expect(formatRange("2021-09", "2023-01", false, LABELS.en)).toBe("Sep 2021 – Jan 2023");
  });

  it("splits bullets from paragraphs", () => {
    expect(splitDescription("Intro\n- one\n• two")).toEqual({ paragraphs: ["Intro"], bullets: ["one", "two"] });
  });
});

describe("ResumeDocument", () => {
  it("sample resume is valid", () => {
    expect(resumeSchema.safeParse(sampleResume()).success).toBe(true);
  });

  for (const templateId of TEMPLATE_IDS) {
    it(`renders a text-based PDF with the "${templateId}" template`, async () => {
      const resume = sampleResume();
      resume.theme.templateId = templateId;
      const buf = await renderToBuffer(<ResumeDocument resume={resume} />);
      expect(buf.subarray(0, 4).toString()).toBe("%PDF");
      const text = pdfText(buf);
      if (text !== null) {
        // ATS: matn nusxalanadigan bo'lishi kerak, o'zbekcha harflar bilan
        expect(text).toContain("Malika Rahimova");
        expect(text).toContain("O'zbek tili");
        expect(text).toContain("To'lov sahifasini");
      }
    }, 30_000);
  }

  it("renders Cyrillic text", async () => {
    const resume = sampleResume();
    resume.locale = "ru";
    resume.content.basics.fullName = "Малика Рахимова";
    const text = pdfText(await renderToBuffer(<ResumeDocument resume={resume} />));
    if (text !== null) expect(text).toContain("Малика Рахимова");
  }, 30_000);
});
