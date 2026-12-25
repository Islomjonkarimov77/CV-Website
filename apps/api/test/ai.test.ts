import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/bootstrap.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { loginAgent, ORIGIN, testEnv } from "./helpers.js";

describe("ai (integration)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  beforeAll(async () => {
    app = await createApp(testEnv({ GEMINI_API_KEY: "test-key", AI_DAILY_LIMIT: "2" }));
    await app.init();
    prisma = app.get(PrismaService);
  });
  afterAll(async () => {
    await app.close();
  });

  const body = { kind: "summary", text: "men dasturchiman", locale: "uz" };

  it("reports status publicly and requires login", async () => {
    expect((await request(app.getHttpServer()).get("/api/v1/ai/status").expect(200)).body).toEqual({ enabled: true });
    await request(app.getHttpServer()).post("/api/v1/ai").set("origin", ORIGIN).send(body).expect(401);
  });

  it("is Premium only, logs usage and enforces the daily limit", async () => {
    const { agent, user } = await loginAgent(app);
    const denied = await agent.post("/api/v1/ai").set("origin", ORIGIN).send(body).expect(403);
    expect(denied.body.error.code).toBe("PLAN_PREMIUM_REQUIRED");

    await prisma.user.update({ where: { id: user.id }, data: { plan: "premium" } });
    const ok = await agent.post("/api/v1/ai").set("origin", ORIGIN).send(body).expect(200);
    expect(ok.body).toEqual({ text: "[AI] men dasturchiman", remaining: 1 });
    await agent.post("/api/v1/ai").set("origin", ORIGIN).send({ ...body, kind: "translate", target: "en" }).expect(200);
    const limited = await agent.post("/api/v1/ai").set("origin", ORIGIN).send(body).expect(429);
    expect(limited.body.error.code).toBe("AI_LIMIT");
    expect(await prisma.aiUsage.count({ where: { userId: user.id } })).toBe(2);

    await agent.post("/api/v1/ai").set("origin", ORIGIN).send({ ...body, kind: "poem" }).expect(400);
  });
});
