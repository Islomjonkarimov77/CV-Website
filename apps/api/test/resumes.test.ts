import type { INestApplication } from "@nestjs/common";
import { createEmptyResume } from "@cv/schema";
import { sampleResume } from "@cv/templates/sample";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { loginAgent, makeApp, ORIGIN } from "./helpers.js";

// supertest ikkilik javobni Buffer sifatida yig'ishi uchun
const binary = (res: NodeJS.ReadableStream & { setEncoding: (e: string) => void }, cb: (err: Error | null, body: Buffer) => void) => {
  const chunks: Buffer[] = [];
  res.on("data", (c: Buffer) => chunks.push(c));
  res.on("end", () => cb(null, Buffer.concat(chunks)));
};

describe("resumes (integration)", () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    app = await makeApp();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });

  async function premium(userId: string) {
    await prisma.user.update({ where: { id: userId }, data: { plan: "premium" } });
  }

  it("creates, reads, updates and deletes a resume", async () => {
    const { agent } = await loginAgent(app);
    const created = await agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: sampleResume() }).expect(201);
    expect(created.body.version).toBe(1);
    const id = created.body.id as string;

    const list = await agent.get("/api/v1/resumes").expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].title).toBe("Namuna CV");

    const changed = sampleResume();
    changed.content.basics.fullName = "Yangi Ism";
    const updated = await agent.put(`/api/v1/resumes/${id}`).set("origin", ORIGIN).send({ resume: changed, version: 1 }).expect(200);
    expect(updated.body.version).toBe(2);
    expect(updated.body.resume.content.basics.fullName).toBe("Yangi Ism");

    await agent.delete(`/api/v1/resumes/${id}`).set("origin", ORIGIN).expect(204);
    await agent.get(`/api/v1/resumes/${id}`).expect(404);
  });

  it("returns 409 when saving an outdated version", async () => {
    const { agent } = await loginAgent(app);
    const { body } = await agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: sampleResume() }).expect(201);
    await agent.put(`/api/v1/resumes/${body.id}`).set("origin", ORIGIN).send({ resume: sampleResume(), version: 1 }).expect(200);
    const res = await agent.put(`/api/v1/resumes/${body.id}`).set("origin", ORIGIN).send({ resume: sampleResume(), version: 1 }).expect(409);
    expect(res.body.error.code).toBe("RESUME_VERSION_CONFLICT");
  });

  it("never exposes another user's resume (IDOR)", async () => {
    const owner = await loginAgent(app);
    const other = await loginAgent(app);
    const { body } = await owner.agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: sampleResume() }).expect(201);
    await other.agent.get(`/api/v1/resumes/${body.id}`).expect(404);
    await other.agent.put(`/api/v1/resumes/${body.id}`).set("origin", ORIGIN).send({ resume: sampleResume(), version: 1 }).expect(404);
    await other.agent.delete(`/api/v1/resumes/${body.id}`).set("origin", ORIGIN).expect(404);
    await other.agent.get(`/api/v1/resumes/${body.id}/export?format=pdf`).expect(404);
  });

  it("rejects invalid resumes with details", async () => {
    const { agent } = await loginAgent(app);
    const bad = createEmptyResume();
    bad.content.basics.email = "nope";
    const res = await agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: bad }).expect(400);
    expect(res.body.error.code).toBe("VALIDATION_FAILED");
    expect(res.body.error.details[0].path).toContain("email");
  });

  it("limits free users to one resume; premium users have no limit", async () => {
    const { agent, user } = await loginAgent(app);
    await agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: sampleResume() }).expect(201);
    const res = await agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: sampleResume() }).expect(403);
    expect(res.body.error.code).toBe("PLAN_LIMIT_RESUMES");
    await premium(user.id);
    await agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: sampleResume() }).expect(201);
  });

  it("exports a free template as PDF; DOCX and premium templates need Premium", async () => {
    const { agent, user } = await loginAgent(app);
    const { body } = await agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: sampleResume() }).expect(201);
    const pdf = await agent.get(`/api/v1/resumes/${body.id}/export?format=pdf`).buffer(true).parse(binary as never).expect(200);
    expect(pdf.headers["content-type"]).toBe("application/pdf");
    expect(Buffer.from(pdf.body).subarray(0, 4).toString()).toBe("%PDF");

    const docxDenied = await agent.get(`/api/v1/resumes/${body.id}/export?format=docx`).expect(403);
    expect(docxDenied.body.error.code).toBe("PREMIUM_REQUIRED");

    const modern = sampleResume();
    modern.theme.templateId = "modern";
    await agent.put(`/api/v1/resumes/${body.id}`).set("origin", ORIGIN).send({ resume: modern, version: 1 }).expect(200);
    await agent.get(`/api/v1/resumes/${body.id}/export?format=pdf`).expect(403);

    await premium(user.id);
    await agent.get(`/api/v1/resumes/${body.id}/export?format=pdf`).expect(200);
    const docx = await agent.get(`/api/v1/resumes/${body.id}/export?format=docx`).buffer(true).parse(binary as never).expect(200);
    expect(docx.headers["content-disposition"]).toContain("Malika_Rahimova_CV.docx");
    expect(Buffer.from(docx.body).subarray(0, 2).toString()).toBe("PK");
  }, 30_000);
});

describe("send to Telegram", () => {
  let app: INestApplication;
  beforeAll(async () => {
    app = await makeApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it("sends the PDF to the user's Telegram chat", async () => {
    const { TelegramService } = await import("../src/telegram/telegram.service.js");
    const tg = app.get(TelegramService);
    const { agent, tgId } = await loginAgent(app);
    const created = await agent.post("/api/v1/resumes").set("origin", ORIGIN).send({ resume: sampleResume() }).expect(201);
    await agent.post(`/api/v1/resumes/${created.body.id}/send-telegram`).set("origin", ORIGIN).expect(200);
    expect(tg.sent.at(-1)).toMatchObject({ method: "sendDocument", params: { chat_id: String(tgId) } });
  });
});
