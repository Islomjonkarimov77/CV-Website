import "reflect-metadata";
import { createHash, createHmac } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { createApp } from "../src/bootstrap.js";
import { loadEnv } from "../src/config/env.js";

export const BOT_TOKEN = "123456:TEST_TOKEN_FOR_TESTS_ONLY";
export const ORIGIN = "http://localhost:3000";

export const testEnv = (extra: Record<string, string> = {}) =>
  loadEnv({
    ...process.env,
    NODE_ENV: "test",
    JWT_SECRET: "test-secret-test-secret-test-secret-1234",
    TELEGRAM_BOT_TOKEN: BOT_TOKEN,
    TELEGRAM_BOT_USERNAME: "cvchi_test_bot",
    WEB_ORIGIN: ORIGIN,
    PUBLIC_WEB_URL: ORIGIN,
    ...extra,
  });

export async function makeApp(): Promise<INestApplication> {
  const app = await createApp(testEnv());
  await app.init();
  return app;
}

export function signTelegram(fields: Record<string, string | number>, token = BOT_TOKEN) {
  const check = Object.keys(fields)
    .sort()
    .map((k) => `${k}=${fields[k]}`)
    .join("\n");
  const secret = createHash("sha256").update(token).digest();
  return { ...fields, hash: createHmac("sha256", secret).update(check).digest("hex") };
}

let nextTgId = Math.floor(Date.now() / 1000) * 10;

/** Telegram orqali kirgan foydalanuvchi uchun cookie saqlaydigan supertest agent. */
export async function loginAgent(app: INestApplication, opts: { tgId?: number } = {}) {
  const agent = request.agent(app.getHttpServer());
  const id = opts.tgId ?? ++nextTgId;
  const res = await agent
    .post("/api/v1/auth/telegram")
    .set("origin", ORIGIN)
    .send(signTelegram({ id, first_name: "Test", username: `u${id}`, auth_date: Math.floor(Date.now() / 1000) }))
    .expect(200);
  return { agent, user: res.body.user as { id: string; plan: string }, tgId: id };
}
