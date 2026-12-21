import "dotenv/config";
import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().url(),
  /** Frontend manzili (CORS va cookie uchun), vergul bilan bir nechta */
  WEB_ORIGIN: z.string().default("http://localhost:3000"),
});

export type Env = z.infer<typeof envSchema>;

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
