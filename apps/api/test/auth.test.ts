import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { verifyTelegramLogin } from "../src/auth/telegram.js";
import { BOT_TOKEN, loginAgent, makeApp, ORIGIN, signTelegram } from "./helpers.js";

const now = () => Math.floor(Date.now() / 1000);

describe("verifyTelegramLogin", () => {
  it("accepts a valid signature and rejects a tampered or stale one", () => {
    const data = signTelegram({ id: 42, first_name: "Ali", auth_date: now() });
    expect(verifyTelegramLogin(data as never, BOT_TOKEN)).toBe(true);
    expect(verifyTelegramLogin({ ...(data as never), id: 43 }, BOT_TOKEN)).toBe(false);
    expect(verifyTelegramLogin(data as never, "999:OTHER")).toBe(false);
    const old = signTelegram({ id: 42, auth_date: now() - 2 * 86_400 });
    expect(verifyTelegramLogin(old as never, BOT_TOKEN)).toBe(false);
  });
});

describe("auth (integration)", () => {
  let app: INestApplication;
  beforeAll(async () => {
    app = await makeApp();
  });
  afterAll(async () => {
    await app.close();
  });

  it("reports enabled providers", async () => {
    const res = await request(app.getHttpServer()).get("/api/v1/auth/providers").expect(200);
    expect(res.body).toEqual({ google: false, telegram: { bot: "cvchi_test_bot" } });
  });

  it("rejects a forged Telegram login", async () => {
    const forged = { ...signTelegram({ id: 7, auth_date: now() }), first_name: "Hacker" };
    await request(app.getHttpServer()).post("/api/v1/auth/telegram").set("origin", ORIGIN).send(forged).expect(401);
  });

  it("logs in with Telegram, sets httpOnly cookies and returns the user", async () => {
    const { agent, user } = await loginAgent(app);
    expect(user.plan).toBe("free");
    const me = await agent.get("/api/v1/auth/me").expect(200);
    expect(me.body.user.id).toBe(user.id);
  });

  it("sets httpOnly cookies", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/v1/auth/telegram")
      .set("origin", ORIGIN)
      .send(signTelegram({ id: 555001, first_name: "C", auth_date: now() }))
      .expect(200);
    const cookies = ([] as string[]).concat(res.headers["set-cookie"] ?? []);
    expect(cookies.some((c) => c.startsWith("cv_at=") && /HttpOnly/i.test(c))).toBe(true);
    expect(cookies.some((c) => c.startsWith("cv_rt=") && /Path=\/api\/v1\/auth/i.test(c))).toBe(true);
  });

  it("returns null for guests and 401 for an invalid session on /me", async () => {
    const guest = await request(app.getHttpServer()).get("/api/v1/auth/me").expect(200);
    expect(guest.body).toEqual({ user: null });
    const res = await request(app.getHttpServer()).get("/api/v1/auth/me").set("cookie", "cv_at=garbage").expect(401);
    expect(res.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("rotates refresh tokens and revokes all sessions when an old one is reused", async () => {
    // Eski refresh tokenni qo'lda qayta yuborish = o'g'irlik
    const login = await request(app.getHttpServer())
      .post("/api/v1/auth/telegram")
      .set("origin", ORIGIN)
      .send(signTelegram({ id: 777123, first_name: "R", auth_date: now() }))
      .expect(200);
    const rt = ([] as string[]).concat(login.headers["set-cookie"] ?? []).find((c) => c.startsWith("cv_rt="))!.split(";")[0]!;
    await request(app.getHttpServer()).post("/api/v1/auth/refresh").set("origin", ORIGIN).set("cookie", rt).expect(200);
    await request(app.getHttpServer()).post("/api/v1/auth/refresh").set("origin", ORIGIN).set("cookie", rt).expect(401);
  });

  it("logout clears the session", async () => {
    const { agent } = await loginAgent(app);
    await agent.post("/api/v1/auth/logout").set("origin", ORIGIN).expect(200);
    await agent.post("/api/v1/auth/refresh").set("origin", ORIGIN).expect(401);
  });

  it("blocks state-changing requests from other origins (CSRF)", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/v1/auth/logout")
      .set("origin", "https://evil.example")
      .expect(403);
    expect(res.body.error.code).toBe("BAD_ORIGIN");
  });
});
