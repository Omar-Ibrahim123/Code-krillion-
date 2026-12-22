import "server-only";
import { timingSafeEqual } from "node:crypto";

/** Constant-time Bearer token check. An unset secret never authorizes. */
export function bearerOk(req: Request, secret: string): boolean {
  if (!secret) return false;
  const h = req.headers.get("authorization") ?? "";
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if (!m) return false;
  const a = Buffer.from(m[1]);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}
