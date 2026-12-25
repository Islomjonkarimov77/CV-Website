import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/bootstrap.js";
import { PrismaService } from "../src/prisma/prisma.service.js";
import { TelegramService } from "../src/telegram/telegram.service.js";
import { loginAgent, ORIGIN, testEnv } from "./helpers.js";

// 1x1 PNG
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
const ADMIN_TG = 777000111;

describe("billing (integration)", () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let tg: TelegramService;

  beforeAll(async () => {
    app = await createApp(
      testEnv({ P2P_CARD_NUMBER: "8600 1234 5678 9012", P2P_CARD_HOLDER: "TEST CARD", ADMIN_TELEGRAM_IDS: String(ADMIN_TG) }),
    );
    await app.init();
    prisma = app.get(PrismaService);
    tg = app.get(TelegramService);
  });
  afterAll(async () => {
    await app.close();
  });

  const webhook = (body: unknown, secret = tg.webhookSecret) =>
    request(app.getHttpServer()).post("/api/v1/webhooks/telegram").set("x-telegram-bot-api-secret-token", secret).send(body);

  it("shows price and available methods", async () => {
    const { agent } = await loginAgent(app);
    const res = await agent.get("/api/v1/billing").expect(200);
    expect(res.body).toMatchObject({
      plan: "free",
      price: { uzs: 15000, stars: 75 },
      methods: { p2p: { cardNumber: "8600 1234 5678 9012", cardHolder: "TEST CARD" }, stars: true },
      pending: null,
    });
  });

  it("P2P: receipt -> admin notified -> admin approves on the site -> premium", async () => {
    const { agent, user } = await loginAgent(app);
    await agent.post("/api/v1/billing/p2p").set("origin", ORIGIN).send({ receipt: "data:text/plain;base64,aGk=" }).expect(400);
    const sentBefore = tg.sent.length;
    const created = await agent.post("/api/v1/billing/p2p").set("origin", ORIGIN).send({ receipt: PNG }).expect(201);
    expect(created.body.status).toBe("pending");
    expect(tg.sent.slice(sentBefore).some((s) => s.method === "sendPhoto" && s.params.chat_id === String(ADMIN_TG))).toBe(true);
    // ikkinchi chek kutilayotgan paytda yuborilmaydi
    await agent.post("/api/v1/billing/p2p").set("origin", ORIGIN).send({ receipt: PNG }).expect(409);
    expect((await agent.get("/api/v1/billing").expect(200)).body.pending.id).toBe(created.body.id);

    // oddiy foydalanuvchi admin API'ga kira olmaydi
    await agent.get("/api/v1/admin/payments").expect(403);

    const { agent: admin } = await loginAgent(app, { tgId: ADMIN_TG });
    const list = await admin.get("/api/v1/admin/payments?status=pending").expect(200);
    expect(list.body.find((p: { id: string }) => p.id === created.body.id)).toMatchObject({ hasReceipt: true, user: { id: user.id } });
    const img = await admin.get(`/api/v1/admin/payments/${created.body.id}/receipt`).expect(200);
    expect(img.headers["content-type"]).toBe("image/png");

    await admin.post(`/api/v1/admin/payments/${created.body.id}/approve`).set("origin", ORIGIN).expect(200);
    await admin.post(`/api/v1/admin/payments/${created.body.id}/reject`).set("origin", ORIGIN).send({}).expect(409);
    const me = await agent.get("/api/v1/auth/me").expect(200);
    expect(me.body.user.plan).toBe("premium");
  });

  it("P2P: admin rejects from the Telegram button", async () => {
    const { agent, user } = await loginAgent(app);
    await loginAgent(app, { tgId: ADMIN_TG });
    const created = await agent.post("/api/v1/billing/p2p").set("origin", ORIGIN).send({ receipt: PNG }).expect(201);
    await webhook({ callback_query: { id: "cb1", from: { id: 42 }, data: `pay:ok:${created.body.id}` } }).expect(200);
    expect((await prisma.payment.findUnique({ where: { id: created.body.id } }))?.status).toBe("pending");
    await webhook({ callback_query: { id: "cb2", from: { id: ADMIN_TG }, data: `pay:no:${created.body.id}`, message: { chat: { id: ADMIN_TG }, message_id: 5, caption: "x" } } }).expect(200);
    expect((await prisma.payment.findUnique({ where: { id: created.body.id } }))?.status).toBe("rejected");
    expect((await prisma.user.findUnique({ where: { id: user.id } }))?.plan).toBe("free");
    const overview = await agent.get("/api/v1/billing").expect(200);
    expect(overview.body.pending).toBeNull();
    expect(overview.body.lastRejected).not.toBeNull();
  });

  it("Stars: invoice -> pre-checkout -> successful payment -> premium (idempotent)", async () => {
    const { agent, user } = await loginAgent(app);
    const inv = await agent.post("/api/v1/billing/stars").set("origin", ORIGIN).expect(200);
    expect(inv.body.url).toContain("t.me");
    const payment = await prisma.payment.findFirstOrThrow({ where: { userId: user.id, method: "stars" } });

    await webhook({}, "wrong-secret-wrong-secret-wrong-secret-wrong-sec").expect(401);

    await webhook({ pre_checkout_query: { id: "pq1", from: { id: 1 }, currency: "XTR", total_amount: 10, invoice_payload: payment.id } }).expect(200);
    expect(tg.sent.at(-1)).toMatchObject({ method: "answerPreCheckoutQuery", params: { ok: false } });
    await webhook({ pre_checkout_query: { id: "pq2", from: { id: 1 }, currency: "XTR", total_amount: 75, invoice_payload: payment.id } }).expect(200);
    expect(tg.sent.at(-1)).toMatchObject({ method: "answerPreCheckoutQuery", params: { ok: true } });

    const paid = {
      message: {
        chat: { id: 1, type: "private" },
        successful_payment: { currency: "XTR", total_amount: 75, invoice_payload: payment.id, telegram_payment_charge_id: `ch_${payment.id}` },
      },
    };
    await webhook(paid).expect(200);
    await webhook(paid).expect(200);
    expect((await prisma.payment.findUnique({ where: { id: payment.id } }))?.status).toBe("approved");
    expect((await prisma.user.findUnique({ where: { id: user.id } }))?.plan).toBe("premium");
    await agent.post("/api/v1/billing/stars").set("origin", ORIGIN).expect(409);
  });

  it("/start replies with a site link", async () => {
    const before = tg.sent.length;
    await webhook({ message: { chat: { id: 99, type: "private" }, text: "/start" } }).expect(200);
    expect(tg.sent.slice(before)[0]).toMatchObject({ method: "sendMessage", params: { chat_id: "99" } });
  });
});
