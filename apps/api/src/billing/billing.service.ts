import { ConflictException, Inject, Injectable, Logger, NotFoundException, ServiceUnavailableException } from "@nestjs/common";
import { PREMIUM_PRICE } from "@cv/schema";
import { adminTelegramIds, ENV, type Env } from "../config/env.js";
import type { Payment, User } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { TelegramService } from "../telegram/telegram.service.js";

const RECEIPT_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
export const MAX_RECEIPT_BYTES = 700_000;

export function parseReceipt(dataUrl: string): { mime: string; data: Buffer } | null {
  const m = RECEIPT_RE.exec(dataUrl);
  if (!m) return null;
  const data = Buffer.from(m[2]!, "base64");
  if (data.length === 0 || data.length > MAX_RECEIPT_BYTES) return null;
  return { mime: m[1]!, data };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const fmtUzs = (n: number) => n.toLocaleString("ru-RU").replace(/\u00a0/g, " ");

export interface PaymentRow {
  id: string;
  method: Payment["method"];
  status: Payment["status"];
  amount: number;
  currency: string;
  note: string | null;
  createdAt: Date;
  reviewedAt: Date | null;
  hasReceipt: boolean;
  user: { id: string; name: string; telegramUsername: string | null; email: string | null; plan: User["plan"] };
}

@Injectable()
export class BillingService {
  private readonly log = new Logger("Billing");

  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly prisma: PrismaService,
    private readonly telegram: TelegramService,
  ) {}

  async overview(user: User) {
    const [pending, lastRejected] = await Promise.all([
      this.prisma.payment.findFirst({ where: { userId: user.id, status: "pending", method: "p2p" }, orderBy: { createdAt: "desc" } }),
      this.prisma.payment.findFirst({ where: { userId: user.id, status: "rejected" }, orderBy: { reviewedAt: "desc" } }),
    ]);
    const card = this.env.P2P_CARD_NUMBER.trim();
    return {
      plan: user.plan,
      price: PREMIUM_PRICE,
      methods: {
        p2p: card ? { cardNumber: card, cardHolder: this.env.P2P_CARD_HOLDER.trim() } : null,
        stars: this.telegram.enabled,
      },
      pending: pending ? { id: pending.id, createdAt: pending.createdAt } : null,
      lastRejected:
        lastRejected && (!pending || (lastRejected.reviewedAt ?? lastRejected.createdAt) > pending.createdAt)
          ? { note: lastRejected.note, reviewedAt: lastRejected.reviewedAt }
          : null,
    };
  }

  async submitP2p(user: User, receipt: { mime: string; data: Buffer }) {
    if (!this.env.P2P_CARD_NUMBER.trim()) throw new ServiceUnavailableException({ code: "P2P_DISABLED", message: "Card payments are off" });
    if (user.plan === "premium") throw new ConflictException({ code: "ALREADY_PREMIUM", message: "Already premium" });
    const existing = await this.prisma.payment.findFirst({ where: { userId: user.id, status: "pending", method: "p2p" } });
    if (existing) throw new ConflictException({ code: "PAYMENT_PENDING", message: "A receipt is already being reviewed" });

    const payment = await this.prisma.payment.create({
      data: {
        userId: user.id,
        method: "p2p",
        amount: PREMIUM_PRICE.uzs,
        currency: "UZS",
        receiptData: new Uint8Array(receipt.data),
        receiptMime: receipt.mime,
      },
    });

    const who = [esc(user.name), user.telegramUsername ? `@${esc(user.telegramUsername)}` : user.email ? esc(user.email) : null]
      .filter(Boolean)
      .join(" · ");
    const caption = `🧾 <b>Yangi chek</b>\n${who}\nSumma: ${fmtUzs(PREMIUM_PRICE.uzs)} so'm\nID: <code>${payment.id}</code>`;
    const keyboard = [
      [
        { text: "✅ Tasdiqlash", callback_data: `pay:ok:${payment.id}` },
        { text: "❌ Rad etish", callback_data: `pay:no:${payment.id}` },
      ],
    ];
    await Promise.all(
      [...adminTelegramIds(this.env)].map((id) => this.telegram.sendPhoto(id, receipt.data, receipt.mime, caption, keyboard)),
    );
    return { id: payment.id, status: payment.status };
  }

  async createStarsInvoice(user: User): Promise<{ url: string }> {
    if (!this.telegram.enabled) throw new ServiceUnavailableException({ code: "STARS_DISABLED", message: "Telegram bot is not configured" });
    if (user.plan === "premium") throw new ConflictException({ code: "ALREADY_PREMIUM", message: "Already premium" });
    const payment = await this.prisma.payment.create({
      data: { userId: user.id, method: "stars", amount: PREMIUM_PRICE.stars, currency: "XTR" },
    });
    const url = await this.telegram.call<string>("createInvoiceLink", {
      title: "CVchi Premium",
      description: "Cheksiz CV, barcha shablonlar, Word (DOCX) va AI yordamchi. Bir martalik to'lov.",
      payload: payment.id,
      currency: "XTR",
      prices: [{ label: "Premium", amount: PREMIUM_PRICE.stars }],
    });
    return { url };
  }

  /** Stars to'lovidan oldin Telegram so'raydi: to'lovni qabul qilamizmi? */
  async checkStarsPayload(paymentId: string, totalAmount: number): Promise<string | null> {
    const p = await this.findPayment(paymentId);
    if (!p || p.method !== "stars" || p.status !== "pending") return "To'lov topilmadi yoki eskirgan. Saytdan qayta urinib ko'ring.";
    if (p.amount !== totalAmount) return "Summa mos emas.";
    const user = await this.prisma.user.findUnique({ where: { id: p.userId } });
    if (user?.plan === "premium") return "Sizda Premium allaqachon bor.";
    return null;
  }

  async completeStars(paymentId: string, chargeId: string, totalAmount: number) {
    const p = await this.findPayment(paymentId);
    if (!p || p.method !== "stars") {
      this.log.error(`Stars to'lovi uchun yozuv yo'q: ${paymentId} (${chargeId})`);
      return;
    }
    if (p.status === "approved") return;
    await this.prisma.$transaction([
      this.prisma.payment.update({
        where: { id: p.id },
        data: { status: "approved", telegramChargeId: chargeId, amount: totalAmount, reviewedAt: new Date() },
      }),
      this.prisma.user.update({ where: { id: p.userId }, data: { plan: "premium" } }),
    ]);
  }

  async list(status: Payment["status"] | undefined, take = 100): Promise<PaymentRow[]> {
    const rows = await this.prisma.payment.findMany({
      where: status ? { status } : {},
      orderBy: { createdAt: "desc" },
      take,
      omit: { receiptData: true },
      include: { user: { select: { id: true, name: true, telegramUsername: true, email: true, plan: true } } },
    });
    return rows.map((r) => ({
      id: r.id,
      method: r.method,
      status: r.status,
      amount: r.amount,
      currency: r.currency,
      note: r.note,
      createdAt: r.createdAt,
      reviewedAt: r.reviewedAt,
      hasReceipt: Boolean(r.receiptMime),
      user: r.user,
    }));
  }

  async receipt(id: string) {
    const p = await this.prisma.payment.findUnique({ where: { id }, select: { receiptData: true, receiptMime: true } });
    if (!p?.receiptData || !p.receiptMime) throw new NotFoundException({ code: "NOT_FOUND", message: "No receipt" });
    return { data: Buffer.from(p.receiptData), mime: p.receiptMime };
  }

  /** Admin qarori (sayt yoki Telegram tugmasi orqali). Faqat kutilayotgan to'lovga ta'sir qiladi. */
  async review(id: string, decision: "approve" | "reject", reviewerId: string | null, note?: string) {
    const p = await this.findPayment(id);
    if (!p) throw new NotFoundException({ code: "NOT_FOUND", message: "Payment not found" });
    if (p.status !== "pending") throw new ConflictException({ code: "ALREADY_REVIEWED", message: `Payment is ${p.status}` });

    const data = { status: decision === "approve" ? ("approved" as const) : ("rejected" as const), reviewedAt: new Date(), reviewedBy: reviewerId, note: note?.trim() || null };
    const [updated, user] = await this.prisma.$transaction([
      this.prisma.payment.update({ where: { id }, data }),
      decision === "approve"
        ? this.prisma.user.update({ where: { id: p.userId }, data: { plan: "premium" } })
        : this.prisma.user.findUniqueOrThrow({ where: { id: p.userId } }),
    ]);

    if (user.telegramId) {
      const site = this.env.PUBLIC_WEB_URL;
      if (decision === "approve")
        await this.telegram.sendMessage(user.telegramId, "🎉 <b>Premium faollashdi!</b>\nEndi barcha shablonlar, Word yuklab olish va cheksiz CV ochiq.", [
          [{ text: "Saytni ochish", url: `${site}/dashboard` }],
        ]);
      else
        await this.telegram.sendMessage(
          user.telegramId,
          `Chekingiz tasdiqlanmadi.${data.note ? `\nSabab: ${esc(data.note)}` : ""}\nSavol bo'lsa, shu botga yozing.`,
        );
    }
    return { id: updated.id, status: updated.status };
  }

  private findPayment(id: string) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return Promise.resolve(null);
    return this.prisma.payment.findUnique({ where: { id }, omit: { receiptData: true } });
  }

  /** Telegram ID orqali admin foydalanuvchini topadi (tugma bosgan admin uchun reviewedBy). */
  async adminUserByTelegram(tgId: number): Promise<{ id: string } | null> {
    if (!adminTelegramIds(this.env).has(String(tgId))) return null;
    const u = await this.prisma.user.findUnique({ where: { telegramId: BigInt(tgId) }, select: { id: true } });
    return u ?? { id: "" };
  }
}
