import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/** Telegram Login Widget qaytaradigan ma'lumot. https://core.telegram.org/widgets/login#checking-authorization */
export const telegramLoginSchema = z.object({
  id: z.coerce.number().int().positive(),
  first_name: z.string().max(256).optional(),
  last_name: z.string().max(256).optional(),
  username: z.string().max(64).optional(),
  photo_url: z.string().url().max(1000).optional(),
  auth_date: z.coerce.number().int().positive(),
  hash: z.string().regex(/^[a-f0-9]{64}$/),
});
export type TelegramLogin = z.infer<typeof telegramLoginSchema>;

const MAX_AGE_SECONDS = 24 * 60 * 60;

/** Imzo to'g'ri va 24 soatdan eski bo'lmasa true. */
export function verifyTelegramLogin(data: TelegramLogin, botToken: string, nowSeconds = Math.floor(Date.now() / 1000)): boolean {
  if (!botToken) return false;
  if (nowSeconds - data.auth_date > MAX_AGE_SECONDS || data.auth_date - nowSeconds > 60) return false;
  const { hash, ...fields } = data;
  const checkString = Object.keys(fields)
    .filter((k) => fields[k as keyof typeof fields] !== undefined)
    .sort()
    .map((k) => `${k}=${fields[k as keyof typeof fields]}`)
    .join("\n");
  const secret = createHash("sha256").update(botToken).digest();
  const expected = createHmac("sha256", secret).update(checkString).digest();
  const given = Buffer.from(hash, "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}
