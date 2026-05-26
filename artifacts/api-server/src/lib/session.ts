import type { Request, Response } from "express";
import { randomUUID } from "crypto";

const SESSION_COOKIE = "booqfindr_sid";
const COOKIE_MAX_AGE = 365 * 24 * 60 * 60 * 1000;

export function getOrCreateSessionId(req: Request, res: Response): string {
  const existing = req.cookies?.[SESSION_COOKIE];
  if (existing && typeof existing === "string" && existing.length > 0) {
    return existing;
  }

  const newId = randomUUID();
  res.cookie(SESSION_COOKIE, newId, {
    maxAge: COOKIE_MAX_AGE,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
  });
  return newId;
}
