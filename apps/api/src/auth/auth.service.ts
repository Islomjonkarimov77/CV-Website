import { Inject, Injectable } from "@nestjs/common";
import { adminTelegramIds, ENV, type Env } from "../config/env.js";
import type { User } from "../generated/prisma/client.js";
import { PrismaService } from "../prisma/prisma.service.js";
import type { GoogleProfile } from "./google.js";
import type { TelegramLogin } from "./telegram.js";

export interface PublicUser {
  id: string;
  name: string;
  email: string | null;
  avatarUrl: string | null;
  telegramUsername: string | null;
  /** Telegram orqali bog'langan: bot CV yubora oladi */
  hasTelegram: boolean;
  plan: User["plan"];
  role: User["role"];
}

export function toPublicUser(u: User): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    avatarUrl: u.avatarUrl,
    telegramUsername: u.telegramUsername,
    hasTelegram: u.telegramId !== null,
    plan: u.plan,
    role: u.role,
  };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly prisma: PrismaService,
  ) {}

  findUser(id: string) {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async upsertTelegramUser(data: TelegramLogin): Promise<User> {
    const name = [data.first_name, data.last_name].filter(Boolean).join(" ") || data.username || "Telegram";
    const role = adminTelegramIds(this.env).has(String(data.id)) ? "admin" : undefined;
    return this.prisma.user.upsert({
      where: { telegramId: BigInt(data.id) },
      create: {
        telegramId: BigInt(data.id),
        telegramUsername: data.username ?? null,
        name,
        avatarUrl: data.photo_url ?? null,
        ...(role ? { role } : {}),
      },
      update: { telegramUsername: data.username ?? null, ...(role ? { role } : {}) },
    });
  }

  async upsertGoogleUser(p: GoogleProfile): Promise<User> {
    const existing = await this.prisma.user.findUnique({ where: { googleId: p.sub } });
    if (existing) return existing;
    // Tasdiqlangan email bilan avval yaratilgan akkaunt bo'lsa, unga bog'laymiz
    if (p.email && p.email_verified) {
      const byEmail = await this.prisma.user.findUnique({ where: { email: p.email } });
      if (byEmail) return this.prisma.user.update({ where: { id: byEmail.id }, data: { googleId: p.sub } });
    }
    return this.prisma.user.create({
      data: {
        googleId: p.sub,
        email: p.email_verified ? (p.email ?? null) : null,
        name: p.name || p.email?.split("@")[0] || "Google",
        avatarUrl: p.picture ?? null,
      },
    });
  }
}
