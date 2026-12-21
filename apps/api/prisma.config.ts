import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  datasource: {
    // `prisma generate` URL'siz ham ishlaydi; migratsiya uchun DATABASE_URL shart.
    url: process.env["DATABASE_URL"] ?? "postgresql://localhost:5432/cv",
  },
});
