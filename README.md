# CVchi

Professional CV yaratish sayti: foydalanuvchi ro'yxatdan o'tmasdan CV to'ldiradi, shablon tanlaydi va PDF yoki Word'da yuklab oladi. Interfeys o'zbek, rus va ingliz tillarida.

Texnik topshiriq: [CV yaratish sayti: texnik topshiriq](https://claude.ai/artifact/KuTJPsZNdyUV2YoF8msE3Y)

## Tuzilma

| Papka | Nima |
| --- | --- |
| `apps/web` | Next.js 16 + shadcn/ui + Tailwind v4, next-intl (uz/ru/en) |
| `apps/api` | NestJS 12 REST API (`/api/v1`), Prisma 7 + PostgreSQL |
| `packages/schema` | Zod sxemalari: CV, tema, tariflar. Web va API bir xil tekshiradi |

## Ishga tushirish

Talablar: Node 22+, pnpm 10, PostgreSQL 16 (yoki `docker compose up -d`).

```bash
pnpm install
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @cv/api db:migrate
pnpm dev          # web: http://localhost:3000, api: http://localhost:4000/api/v1
```

## Tekshiruvlar

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

Har PR GitHub Actions'da shu tekshiruvlardan o'tadi.

## Jonli muhit

| Qism | Qayerda | Eslatma |
| --- | --- | --- |
| Sayt (`apps/web`) | Vercel, `cv-website` loyihasi | `main`ga push bo'lsa o'zi yangilanadi. `API_URL` = API manzili |
| API (`apps/api`) | Render, `cvchi-api` (Blueprint: `render.yaml`) | Free tarif, Frankfurt. Kalitlar Render panelida |
| Baza | Neon, `CVchi` loyihasi (Frankfurt) | `DATABASE_URL` faqat Render panelida saqlanadi |

Brauzer API'ga sayt domeni orqali boradi (`/api/v1/*` → `API_URL`), shuning uchun kirish cookie'lari birinchi tomon bo'ladi.
`API_URL` Vercel'da o'zgarsa, yangi deploy kerak (rewrite build vaqtida yoziladi).
