import type { NextFunction, Request, Response } from "express";

const SAFE = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * CSRF himoyasi: holatni o'zgartiradigan so'rovlar faqat o'z saytimizdan kelishi kerak.
 * Brauzer Origin headerini soxtalashtira olmaydi. Webhook yo'llari (o'z imzosi bor) bundan mustasno.
 */
export function originCheck(allowed: string[], exemptPrefixes: string[] = []) {
  const origins = new Set(allowed.map((o) => o.replace(/\/$/, "")));
  return (req: Request, res: Response, next: NextFunction) => {
    if (SAFE.has(req.method) || exemptPrefixes.some((p) => req.path.startsWith(p))) return next();
    const origin = req.get("origin");
    if (origin && origins.has(origin)) return next();
    res.status(403).json({
      error: { code: "BAD_ORIGIN", message: "Request origin is not allowed", details: [] },
      requestId: (req as Request & { id?: string }).id ?? "unknown",
    });
  };
}
