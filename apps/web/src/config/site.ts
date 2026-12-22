/** Brend nomi bitta joyda: o'zgartirish uchun faqat shu yerni tahrirlang. */
export const siteConfig = {
  name: "CVchi",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000",
} as const;
