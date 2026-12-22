import type { Response } from "express";
import { type Env, isProd } from "../config/env.js";

export const ACCESS_COOKIE = "cv_at";
export const REFRESH_COOKIE = "cv_rt";
export const OAUTH_STATE_COOKIE = "cv_oauth_state";
export const ACCESS_TTL_SECONDS = 15 * 60;
export const REFRESH_TTL_DAYS = 30;

// Brauzer API'ga sayt domeni orqali (Next proxy) murojaat qiladi: cookie birinchi tomon, SameSite=Lax.
const base = (env: Env) => ({ httpOnly: true, secure: isProd(env), sameSite: "lax" as const });

export function setAuthCookies(res: Response, env: Env, access: string, refresh: string) {
  res.cookie(ACCESS_COOKIE, access, { ...base(env), path: "/", maxAge: ACCESS_TTL_SECONDS * 1000 });
  res.cookie(REFRESH_COOKIE, refresh, { ...base(env), path: "/api/v1/auth", maxAge: REFRESH_TTL_DAYS * 86_400_000 });
}

export function clearAuthCookies(res: Response, env: Env) {
  res.clearCookie(ACCESS_COOKIE, { ...base(env), path: "/" });
  res.clearCookie(REFRESH_COOKIE, { ...base(env), path: "/api/v1/auth" });
}
