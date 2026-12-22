import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

const nextConfig: NextConfig = {
  transpilePackages: ["@cv/schema", "@cv/templates"],
  poweredByHeader: false,
  // API sayt domeni orqali proksilanadi: auth cookie'lar birinchi tomon bo'ladi (Safari ham bloklamaydi)
  async rewrites() {
    const api = (process.env.API_URL ?? "http://localhost:4000").replace(/\/$/, "");
    return [{ source: "/api/v1/:path*", destination: `${api}/api/v1/:path*` }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
