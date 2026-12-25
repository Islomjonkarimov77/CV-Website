import { createHash } from "node:crypto";
import { Inject, Injectable, Logger, type OnApplicationBootstrap } from "@nestjs/common";
import { ENV, type Env, isProd, publicApiUrl } from "../config/env.js";

export const WEBHOOK_PATH = "/api/v1/webhooks/telegram";

type InlineKeyboard = { text: string; url?: string; callback_data?: string }[][];

/**
 * Telegram Bot API uchun yupqa mijoz (kutubxonasiz). Testda tashqariga so'rov yubormaydi,
 * yuborilganlarni `sent` ro'yxatiga yozadi.
 */
@Injectable()
export class TelegramService implements OnApplicationBootstrap {
  private readonly log = new Logger("Telegram");
  readonly sent: { method: string; params: Record<string, unknown> }[] = [];

  constructor(@Inject(ENV) private readonly env: Env) {}

  get enabled(): boolean {
    return Boolean(this.env.TELEGRAM_BOT_TOKEN);
  }

  /** Webhook so'rovlarini tekshirish uchun maxfiy kalit (JWT_SECRET'dan olinadi, alohida env kerak emas). */
  get webhookSecret(): string {
    return createHash("sha256").update(`tg-webhook:${this.env.JWT_SECRET}`).digest("hex").slice(0, 48);
  }

  async onApplicationBootstrap() {
    const base = publicApiUrl(this.env);
    if (!this.enabled || !isProd(this.env) || !base) return;
    try {
      await this.call("setWebhook", {
        url: `${base}${WEBHOOK_PATH}`,
        secret_token: this.webhookSecret,
        allowed_updates: ["message", "callback_query", "pre_checkout_query"],
      });
      this.log.log("Webhook o'rnatildi");
    } catch (e) {
      this.log.error(`Webhook o'rnatilmadi: ${(e as Error).message}`);
    }
  }

  async call<T = unknown>(method: string, params: Record<string, unknown> = {}): Promise<T> {
    if (this.env.NODE_ENV === "test") {
      this.sent.push({ method, params });
      return (method === "createInvoiceLink" ? "https://t.me/$test-invoice" : true) as T;
    }
    if (!this.enabled) throw new Error("Telegram bot sozlanmagan");
    const res = await fetch(`https://api.telegram.org/bot${this.env.TELEGRAM_BOT_TOKEN}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(params),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json()) as { ok: boolean; result?: T; description?: string };
    if (!data.ok) throw new Error(`${method}: ${data.description ?? res.status}`);
    return data.result as T;
  }

  /** Xabar yuborishda xato bo'lsa (foydalanuvchi botni bloklagan va h.k.) asosiy ish to'xtamaydi. */
  async sendMessage(chatId: number | string | bigint, text: string, keyboard?: InlineKeyboard) {
    if (!this.enabled) return;
    try {
      await this.call("sendMessage", {
        chat_id: String(chatId),
        text,
        parse_mode: "HTML",
        link_preview_options: { is_disabled: true },
        ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
      });
    } catch (e) {
      this.log.warn(`sendMessage ${chatId}: ${(e as Error).message}`);
    }
  }

  /** Fayl yuborish (CV PDF). Xato bo'lsa tashlaydi: chaqiruvchi foydalanuvchiga aytishi kerak. */
  async sendDocument(chatId: number | string | bigint, file: Buffer, fileName: string, mime: string, caption: string) {
    if (!this.enabled) throw new Error("Telegram bot sozlanmagan");
    if (this.env.NODE_ENV === "test") {
      this.sent.push({ method: "sendDocument", params: { chat_id: String(chatId), fileName, caption } });
      return;
    }
    const form = new FormData();
    form.set("chat_id", String(chatId));
    form.set("caption", caption);
    form.set("parse_mode", "HTML");
    form.set("document", new Blob([new Uint8Array(file)], { type: mime }), fileName);
    const res = await fetch(`https://api.telegram.org/bot${this.env.TELEGRAM_BOT_TOKEN}/sendDocument`, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(30_000),
    });
    const data = (await res.json()) as { ok: boolean; description?: string; error_code?: number };
    if (!data.ok) throw Object.assign(new Error(data.description ?? "sendDocument failed"), { code: data.error_code });
  }

  async sendPhoto(chatId: number | string | bigint, photo: Buffer, mime: string, caption: string, keyboard?: InlineKeyboard) {
    if (!this.enabled) return;
    if (this.env.NODE_ENV === "test") {
      this.sent.push({ method: "sendPhoto", params: { chat_id: String(chatId), caption, keyboard } });
      return;
    }
    try {
      const form = new FormData();
      form.set("chat_id", String(chatId));
      form.set("caption", caption);
      form.set("parse_mode", "HTML");
      if (keyboard) form.set("reply_markup", JSON.stringify({ inline_keyboard: keyboard }));
      form.set("photo", new Blob([new Uint8Array(photo)], { type: mime }), `receipt.${mime.split("/")[1] ?? "jpg"}`);
      const res = await fetch(`https://api.telegram.org/bot${this.env.TELEGRAM_BOT_TOKEN}/sendPhoto`, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(20_000),
      });
      const data = (await res.json()) as { ok: boolean; description?: string };
      if (!data.ok) throw new Error(data.description);
    } catch (e) {
      this.log.warn(`sendPhoto ${chatId}: ${(e as Error).message}`);
    }
  }
}
