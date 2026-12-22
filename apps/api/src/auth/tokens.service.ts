import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { jwtVerify, SignJWT } from "jose";
import { ENV, type Env } from "../config/env.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { ACCESS_TTL_SECONDS, REFRESH_TTL_DAYS } from "./cookies.js";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

@Injectable()
export class TokensService {
  private readonly key: Uint8Array;

  constructor(
    @Inject(ENV) env: Env,
    private readonly prisma: PrismaService,
  ) {
    this.key = new TextEncoder().encode(env.JWT_SECRET);
  }

  signAccess(userId: string): Promise<string> {
    return new SignJWT({})
      .setProtectedHeader({ alg: "HS256" })
      .setSubject(userId)
      .setIssuedAt()
      .setExpirationTime(`${ACCESS_TTL_SECONDS}s`)
      .sign(this.key);
  }

  async verifyAccess(token: string): Promise<string | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, { algorithms: ["HS256"] });
      return typeof payload.sub === "string" ? payload.sub : null;
    } catch {
      return null;
    }
  }

  async createRefresh(userId: string, meta: { userAgent?: string; ip?: string }): Promise<string> {
    const raw = randomBytes(32).toString("base64url");
    await this.prisma.session.create({
      data: {
        userId,
        refreshTokenHash: sha256(raw),
        userAgent: meta.userAgent?.slice(0, 300),
        ip: meta.ip?.slice(0, 64),
        expiresAt: new Date(Date.now() + REFRESH_TTL_DAYS * 86_400_000),
      },
    });
    return raw;
  }

  /**
   * Refresh tokenni almashtiradi (rotatsiya). Bekor qilingan token qayta ishlatilsa,
   * bu o'g'irlik belgisi: foydalanuvchining barcha sessiyalari yopiladi.
   */
  async rotate(raw: string, meta: { userAgent?: string; ip?: string }): Promise<{ userId: string; refresh: string } | null> {
    const session = await this.prisma.session.findUnique({ where: { refreshTokenHash: sha256(raw) } });
    if (!session) return null;
    if (session.revokedAt) {
      await this.prisma.session.updateMany({ where: { userId: session.userId, revokedAt: null }, data: { revokedAt: new Date() } });
      return null;
    }
    if (session.expiresAt < new Date()) return null;
    const revoked = await this.prisma.session.updateMany({
      where: { id: session.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    if (revoked.count === 0) return null; // parallel so'rov allaqachon almashtirgan
    return { userId: session.userId, refresh: await this.createRefresh(session.userId, meta) };
  }

  async revoke(raw: string): Promise<void> {
    await this.prisma.session.updateMany({
      where: { refreshTokenHash: sha256(raw), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
