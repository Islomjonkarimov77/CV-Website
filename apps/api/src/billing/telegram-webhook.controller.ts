import { ConflictException, Controller, Headers, HttpCode, Inject, Logger, Post, Req, UnauthorizedException } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import type { Request } from "express";
import { timingSafeEqual } from "node:crypto";
import { ENV, type Env } from "../config/env.js";
import { TelegramService } from "../telegram/telegram.service.js";
import { BillingService } from "./billing.service.js";

interface TgUser { id: number; first_name?: string }
interface Update {
  message?: {
    chat: { id: number; type: string };
    from?: TgUser;
    text?: string;
    successful_payment?: { currency: string; total_amount: number; invoice_payload: string; telegram_payment_charge_id: string };
  };
  callback_query?: { id: string; from: TgUser; data?: string; message?: { chat: { id: number }; message_id: number; caption?: string } };
  pre_checkout_query?: { id: string; from: TgUser; currency: string; total_amount: number; invoice_payload: string };
}

/** Telegram botdan keladigan yangilanishlar: /start, Stars to'lovi, admin tugmalari. */
@Controller("webhooks/telegram")
@SkipThrottle()
export class TelegramWebhookController {
  private readonly log = new Logger("TelegramWebhook");

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly telegram: TelegramService,
    private readonly billing: BillingService,
  ) {}

  @Post()
  @HttpCode(200)
  async handle(@Headers("x-telegram-bot-api-secret-token") secret: string | undefined, @Req() req: Request) {
    const expected = Buffer.from(this.telegram.webhookSecret);
    const given = Buffer.from(secret ?? "");
    if (!this.telegram.enabled || given.length !== expected.length || !timingSafeEqual(given, expected))
      throw new UnauthorizedException({ code: "BAD_SECRET", message: "Bad secret" });

    const update = req.body as Update;
    try {
      if (update.pre_checkout_query) await this.preCheckout(update.pre_checkout_query);
      else if (update.message?.successful_payment) await this.paid(update.message);
      else if (update.callback_query) await this.callback(update.callback_query);
      else if (update.message?.text?.startsWith("/start")) await this.start(update.message.chat.id);
    } catch (e) {
      // Telegram 200 olmasa qayta-qayta yuboradi, shuning uchun xatoni yozib qo'yib 200 qaytaramiz
      this.log.error(`Update ishlanmadi: ${(e as Error).message}`);
    }
    return { ok: true };
  }

  private async preCheckout(q: NonNullable<Update["pre_checkout_query"]>) {
    const error = q.currency === "XTR" ? await this.billing.checkStarsPayload(q.invoice_payload, q.total_amount) : "Faqat Telegram Stars.";
    await this.telegram.call("answerPreCheckoutQuery", { pre_checkout_query_id: q.id, ok: !error, ...(error ? { error_message: error } : {}) });
  }

  private async paid(m: NonNullable<Update["message"]>) {
    const sp = m.successful_payment!;
    await this.billing.completeStars(sp.invoice_payload, sp.telegram_payment_charge_id, sp.total_amount);
    await this.telegram.sendMessage(m.chat.id, "🎉 <b>Premium faollashdi!</b>\nSaytga qayting: sahifani yangilasangiz, barcha imkoniyatlar ochiladi.", [
      [{ text: "Saytni ochish", url: `${this.env.PUBLIC_WEB_URL}/dashboard` }],
    ]);
  }

  private async callback(q: NonNullable<Update["callback_query"]>) {
    const m = /^pay:(ok|no):([0-9a-f-]{36})$/.exec(q.data ?? "");
    const admin = await this.billing.adminUserByTelegram(q.from.id);
    if (!m || !admin) {
      await this.telegram.call("answerCallbackQuery", { callback_query_id: q.id, text: "Ruxsat yo'q" });
      return;
    }
    const decision = m[1] === "ok" ? "approve" : "reject";
    let text: string;
    try {
      await this.billing.review(m[2]!, decision, admin.id || null);
      text = decision === "approve" ? "✅ Tasdiqlandi" : "❌ Rad etildi";
    } catch (e) {
      text = e instanceof ConflictException ? "Bu chek allaqachon ko'rib chiqilgan" : "Xatolik";
    }
    await this.telegram.call("answerCallbackQuery", { callback_query_id: q.id, text });
    if (q.message) {
      await this.telegram
        .call("editMessageCaption", {
          chat_id: q.message.chat.id,
          message_id: q.message.message_id,
          caption: `${q.message.caption ?? ""}\n\n${text}`,
        })
        .catch(() => undefined);
    }
  }

  private async start(chatId: number) {
    await this.telegram.sendMessage(
      chatId,
      "Salom! 👋 Bu <b>CVchi</b> boti.\nSaytda 5 daqiqada chiroyli CV tuzing va PDF qilib yuklab oling. Birinchi CV bepul.",
      [[{ text: "CV yaratish", url: `${this.env.PUBLIC_WEB_URL}/editor` }]],
    );
  }
}
