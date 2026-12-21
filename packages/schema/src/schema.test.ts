import { describe, expect, it } from "vitest";
import {
  canCreateResume,
  canUseTemplate,
  computeCompleteness,
  createEmptyResume,
  createId,
  resumeSchema,
} from "./index.js";

describe("resumeSchema", () => {
  it("accepts an empty resume", () => {
    const resume = createEmptyResume("uz");
    expect(resumeSchema.safeParse(resume).success).toBe(true);
  });

  it("uses localized section titles", () => {
    expect(createEmptyResume("ru").content.sections[0]?.title).toBe("Опыт работы");
    expect(createEmptyResume("en").content.sections[1]?.title).toBe("Education");
  });

  it("rejects a bad month and a bad email", () => {
    const resume = createEmptyResume();
    resume.content.basics.email = "not-an-email";
    expect(resumeSchema.safeParse(resume).success).toBe(false);

    const r2 = createEmptyResume();
    r2.content.sections[0] = {
      ...r2.content.sections[0]!,
      type: "experience",
      items: [
        {
          id: createId(),
          position: "Dev",
          company: "X",
          location: "",
          startDate: "2024-13",
          endDate: "",
          current: true,
          description: "",
        },
      ],
    };
    expect(resumeSchema.safeParse(r2).success).toBe(false);
  });

  it("rejects javascript: links", () => {
    const resume = createEmptyResume();
    resume.content.basics.links.push({ id: createId(), label: "x", url: "javascript:alert(1)" });
    expect(resumeSchema.safeParse(resume).success).toBe(false);
  });
});

describe("computeCompleteness", () => {
  it("is 0 for an empty resume and lists what is missing", () => {
    const { score, missing } = computeCompleteness(createEmptyResume().content);
    expect(score).toBe(0);
    expect(missing).toContain("fullName");
  });

  it("is 100 when everything is filled", () => {
    const r = createEmptyResume();
    Object.assign(r.content.basics, {
      fullName: "Ali Valiyev",
      headline: "Frontend dasturchi",
      email: "ali@example.com",
      phone: "+998901234567",
    });
    r.content.summary = "x".repeat(60);
    for (const s of r.content.sections) {
      (s.items as unknown[]).push({ id: createId() });
    }
    expect(computeCompleteness(r.content).score).toBe(100);
  });
});

describe("billing", () => {
  it("limits free users", () => {
    expect(canCreateResume("free", 0)).toBe(true);
    expect(canCreateResume("free", 1)).toBe(false);
    expect(canCreateResume("premium", 10)).toBe(true);
    expect(canUseTemplate("free", "modern")).toBe(false);
    expect(canUseTemplate("free", "classic")).toBe(true);
  });
});

describe("photo", () => {
  it("accepts a small JPEG data URL and rejects other strings", () => {
    const ok = createEmptyResume();
    ok.content.basics.photo = "data:image/jpeg;base64,/9j/4AAQSkZJRg==";
    expect(resumeSchema.safeParse(ok).success).toBe(true);

    const bad = createEmptyResume();
    bad.content.basics.photo = "https://evil.example/x.svg";
    expect(resumeSchema.safeParse(bad).success).toBe(false);

    const svg = createEmptyResume();
    svg.content.basics.photo = "data:image/svg+xml;base64,PHN2Zz4=";
    expect(resumeSchema.safeParse(svg).success).toBe(false);
  });
});
