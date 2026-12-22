import type { Resume } from "@cv/schema";
import { contactItems, LABELS, splitDescription, visibleSections } from "@cv/templates";
import { BorderStyle, Document, Packer, Paragraph, TabStopType, TextRun } from "docx";

const FONT: Record<Resume["theme"]["font"], string> = { inter: "Calibri", roboto: "Arial", merriweather: "Georgia" };

/**
 * Word (DOCX) versiyasi: ATS va ish beruvchilar tahrir qila oladigan oddiy, bir ustunli hujjat.
 * Shablon dizayni emas, mazmun va tartib saqlanadi.
 */
export async function buildDocx(resume: Resume): Promise<Buffer> {
  const labels = LABELS[resume.locale];
  const color = resume.theme.color.replace("#", "");
  const font = FONT[resume.theme.font];
  const { basics, summary } = resume.content;
  const children: Paragraph[] = [];

  const heading = (text: string) =>
    new Paragraph({
      spacing: { before: 240, after: 80 },
      border: { bottom: { style: BorderStyle.SINGLE, size: 6, color, space: 2 } },
      children: [new TextRun({ text: text.toUpperCase(), bold: true, color, size: 22 })],
    });
  const body = (text: string) => new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text, size: 20 })] });
  const description = (text: string) => {
    const { paragraphs, bullets } = splitDescription(text);
    for (const p of paragraphs) children.push(body(p));
    for (const b of bullets) children.push(new Paragraph({ bullet: { level: 0 }, spacing: { after: 20 }, children: [new TextRun({ text: b, size: 20 })] }));
  };

  children.push(new Paragraph({ children: [new TextRun({ text: basics.fullName, bold: true, size: 40 })] }));
  if (basics.headline) children.push(new Paragraph({ spacing: { after: 60 }, children: [new TextRun({ text: basics.headline, color, size: 24 })] }));
  const contacts = contactItems(resume);
  if (contacts.length) children.push(new Paragraph({ children: [new TextRun({ text: contacts.join("  ·  "), size: 18, color: "555555" })] }));

  if (summary.trim()) {
    children.push(heading(labels.summary));
    description(summary);
  }

  for (const s of visibleSections(resume, labels)) {
    children.push(heading(s.title));
    if (s.kind === "chips") {
      children.push(body(s.chips.map((c) => (c.detail ? `${c.label} (${c.detail})` : c.label)).join(", ")));
      continue;
    }
    for (const e of s.entries) {
      children.push(
        new Paragraph({
          spacing: { before: 120 },
          tabStops: [{ type: TabStopType.RIGHT, position: 9600 }],
          children: [
            new TextRun({ text: e.title, bold: true, size: 21 }),
            ...(e.date ? [new TextRun({ text: `\t${e.date}`, size: 18, color: "555555" })] : []),
          ],
        }),
      );
      const sub = [e.subtitle, e.location].filter(Boolean).join(" · ");
      if (sub) children.push(new Paragraph({ children: [new TextRun({ text: sub, size: 20, color: "555555" })] }));
      if (e.url) children.push(new Paragraph({ children: [new TextRun({ text: e.url, size: 18, color })] }));
      description(e.description);
    }
  }

  const doc = new Document({
    creator: "CVchi",
    title: basics.fullName || resume.title,
    styles: { default: { document: { run: { font, size: 20 } } } },
    sections: [{ properties: { page: { margin: { top: 1000, bottom: 1000, left: 1100, right: 1100 } } }, children }],
  });
  return Packer.toBuffer(doc);
}
