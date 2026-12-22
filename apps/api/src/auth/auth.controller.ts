import { randomBytes, timingSafeEqual } from "node:crypto";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  Inject,
  Post,
  Query,
  Req,
  Res,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Request, Response } from "express";
import { ZodValidationPipe } from "../common/zod-validation.pipe.js";
import { ENV, type Env, isProd } from "../config/env.js";
import type { User } from "../generated/prisma/client.js";
import { AuthService, toPublicUser } from "./auth.service.js";
import { ACCESS_COOKIE, clearAuthCookies, OAUTH_STATE_COOKIE, REFRESH_COOKIE, setAuthCookies } from "./cookies.js";
import { exchangeGoogleCode, googleAuthUrl } from "./google.js";
import { type TelegramLogin, telegramLoginSchema, verifyTelegramLogin } from "./telegram.js";
import { TokensService } from "./tokens.service.js";

const meta = (req: Request) => ({ userAgent: req.get("user-agent") ?? undefined, ip: req.ip });

@Controller("auth")
@Throttle({ default: { limit: 10, ttl: 60_000 } })
export class AuthController {
  constructor(
    @Inject(ENV) private readonly env: Env,
    private readonly auth: AuthService,
    private readonly tokens: TokensService,
  ) {}

  /** Frontend qaysi kirish usullari yoqilganini bilishi uchun. */
  @Get("providers")
  providers() {
    return {
      google: Boolean(this.env.GOOGLE_CLIENT_ID && this.env.GOOGLE_CLIENT_SECRET),
      telegram: this.env.TELEGRAM_BOT_TOKEN && this.env.TELEGRAM_BOT_USERNAME ? { bot: this.env.TELEGRAM_BOT_USERNAME } : null,
    };
  }

  private async startSession(req: Request, res: Response, user: User) {
    const [access, refresh] = await Promise.all([this.tokens.signAccess(user.id), this.tokens.createRefresh(user.id, meta(req))]);
    setAuthCookies(res, this.env, access, refresh);
  }

  @Post("telegram")
  @HttpCode(200)
  async telegram(@Body(new ZodValidationPipe(telegramLoginSchema)) body: TelegramLogin, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    if (!this.env.TELEGRAM_BOT_TOKEN) throw new ServiceUnavailableException({ code: "PROVIDER_DISABLED", message: "Telegram login is not configured" });
    if (!verifyTelegramLogin(body, this.env.TELEGRAM_BOT_TOKEN)) {
      throw new UnauthorizedException({ code: "INVALID_TELEGRAM_SIGNATURE", message: "Telegram login could not be verified" });
    }
    const user = await this.auth.upsertTelegramUser(body);
    await this.startSession(req, res, user);
    return { user: toPublicUser(user) };
  }

  @Get("google")
  google(@Query("next") next: string | undefined, @Res() res: Response) {
    if (!this.env.GOOGLE_CLIENT_ID) throw new ServiceUnavailableException({ code: "PROVIDER_DISABLED", message: "Google login is not configured" });
    const state = randomBytes(16).toString("base64url");
    const safeNext = typeof next === "string" && /^\/[a-z]{2}(\/[\w\-/]*)?$/.test(next) ? next : "/";
    res.cookie(OAUTH_STATE_COOKIE, `${state}|${safeNext}`, {
      httpOnly: true,
      secure: isProd(this.env),
      sameSite: "lax",
      path: "/api/v1/auth/google",
      maxAge: 10 * 60_000,
    });
    res.redirect(googleAuthUrl(this.env, state));
  }

  @Get("google/callback")
  async googleCallback(@Query("code") code: string | undefined, @Query("state") state: string | undefined, @Req() req: Request, @Res() res: Response) {
    const stored = String(req.cookies?.[OAUTH_STATE_COOKIE] ?? "");
    const [expected, next = "/"] = stored.split("|");
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/api/v1/auth/google" });
    const web = this.env.PUBLIC_WEB_URL.replace(/\/$/, "");
    if (!code || !state || !expected || state.length !== expected.length || !timingSafeEqual(Buffer.from(state), Buffer.from(expected))) {
      return res.redirect(`${web}/uz/login?error=google`);
    }
    try {
      const user = await this.auth.upsertGoogleUser(await exchangeGoogleCode(this.env, code));
      await this.startSession(req, res, user);
      return res.redirect(`${web}${next}`);
    } catch {
      return res.redirect(`${web}/uz/login?error=google`);
    }
  }

  @Post("refresh")
  @HttpCode(200)
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw: unknown = req.cookies?.[REFRESH_COOKIE];
    const rotated = typeof raw === "string" && raw ? await this.tokens.rotate(raw, meta(req)) : null;
    if (!rotated) {
      clearAuthCookies(res, this.env);
      throw new UnauthorizedException({ code: "SESSION_EXPIRED", message: "Please log in again" });
    }
    setAuthCookies(res, this.env, await this.tokens.signAccess(rotated.userId), rotated.refresh);
    return { ok: true };
  }

  @Post("logout")
  @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const raw: unknown = req.cookies?.[REFRESH_COOKIE];
    if (typeof raw === "string" && raw) await this.tokens.revoke(raw);
    clearAuthCookies(res, this.env);
    return { ok: true };
  }

  /**
   * Mehmon (hech qanday sessiya cookie'si yo'q) uchun 200 + null qaytaradi, shunda har sahifada
   * keraksiz 401 bo'lmaydi. Access token eskirgan bo'lsa 401 — frontend refresh qiladi.
   */
  @Get("me")
  async me(@Req() req: Request) {
    const at: unknown = req.cookies?.[ACCESS_COOKIE];
    const rt: unknown = req.cookies?.[REFRESH_COOKIE];
    if (!at && !rt) return { user: null };
    const userId = typeof at === "string" && at ? await this.tokens.verifyAccess(at) : null;
    const user = userId ? await this.auth.findUser(userId) : null;
    if (!user) throw new UnauthorizedException({ code: "UNAUTHENTICATED", message: "Login required" });
    return { user: toPublicUser(user) };
  }
}
