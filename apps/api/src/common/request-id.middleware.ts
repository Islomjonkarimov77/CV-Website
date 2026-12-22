import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const VALID = /^[a-zA-Z0-9-]{8,64}$/;

/** Har so'rovga requestId beradi (loglar va xatolarda qidirish uchun). */
export function requestId(req: Request & { id?: string }, res: Response, next: NextFunction) {
  const incoming = req.header("x-request-id");
  req.id = incoming && VALID.test(incoming) ? incoming : randomUUID();
  res.setHeader("x-request-id", req.id);
  next();
}
