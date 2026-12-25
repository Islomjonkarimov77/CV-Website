import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  /** Ishonchli proksilar soni: Render = 1, Vercel rewrite + Render = 2 (so'rovlar limiti haqiqiy IP bo'yicha bo'lishi uchun) */
  TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(1),
  DATABASE_URL: z.string().url(),
  /** Frontend manzili (CORS va cookie uchun), vergul bilan bir nechta */
  WEB_ORIGIN: z.string().default("http://localhost:3000"),
  /** Foydalanuvchi ko'radigan sayt manzili (OAuth qaytish manzili shu orqali, proxy bilan) */
  PUBLIC_WEB_URL: z.string().url().default("http://localhost:3000"),
  /** Access token imzosi uchun, kamida 32 belgi */
  JWT_SECRET: z.string().min(32),
  GOOGLE_CLIENT_ID: z.string().default(""),
  GOOGLE_CLIENT_SECRET: z.string().default(""),
  TELEGRAM_BOT_TOKEN: z.string().default(""),
  TELEGRAM_BOT_USERNAME: z.string().default(""),
  /** Vergul bilan Telegram ID'lar: shu foydalanuvchilar admin bo'ladi */
  ADMIN_TELEGRAM_IDS: z.string().default(""),
  /** API'ning tashqi manzili (Telegram webhook uchun). Render o'zi RENDER_EXTERNAL_URL beradi. */
  PUBLIC_API_URL: z.string().default(""),
  RENDER_EXTERNAL_URL: z.string().default(""),
  /** Karta orqali (P2P) to'lov: karta raqami va egasining ismi. Bo'sh bo'lsa P2P o'chiq. */
  P2P_CARD_NUMBER: z.string().default(""),
  P2P_CARD_HOLDER: z.string().default(""),
  /** AI yordamchi (Premium). Bo'sh bo'lsa AI tugmalari "tez orada" bo'lib turadi. */
  GEMINI_API_KEY: z.string().default(""),
  /** Vergul bilan modellar: birinchisi band bo'lsa keyingisi ishlatiladi */
  GEMINI_MODELS: z.string().default("gemini-3.6-flash,gemini-3.5-flash-lite"),
  /** Bitta foydalanuvchi uchun kunlik AI so'rovlar chegarasi */
  AI_DAILY_LIMIT: z.coerce.number().int().positive().default(60),
});

export type Env = z.infer<typeof envSchema>;

export const isProd = (env: Env) => env.NODE_ENV === "production";
export const adminTelegramIds = (env: Env) =>
  new Set(env.ADMIN_TELEGRAM_IDS.split(",").map((s) => s.trim()).filter(Boolean));

export const publicApiUrl = (env: Env) => (env.PUBLIC_API_URL || env.RENDER_EXTERNAL_URL).replace(/\/+$/, "");

/** Env noto'g'ri bo'lsa ilova umuman ishga tushmaydi va aniq xato chiqaradi. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `  ${i.path.join(".")}: ${i.message}`).join("\n");
    throw new Error(`Env o'zgaruvchilari noto'g'ri:\n${issues}`);
  }
  return parsed.data;
}

export const ENV = Symbol("ENV");
