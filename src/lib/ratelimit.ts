import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { env } from "@/src/config/env";

export interface LimitResult {
  ok: boolean;
  retryAfterMs: number;
}

const memory = new Map<string, number[]>();

function memoryLimit(key: string, limit: number, windowMs: number): LimitResult {
  const now = Date.now();
  const hits = (memory.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    memory.set(key, hits);
    return { ok: false, retryAfterMs: windowMs - (now - hits[0]) };
  }
  hits.push(now);
  memory.set(key, hits);
  if (memory.size > 50_000) memory.clear();
  return { ok: true, retryAfterMs: 0 };
}

const upstash = new Map<string, Ratelimit>();

function upstashLimiter(limit: number): Ratelimit | null {
  const url = env.upstashUrl();
  const token = env.upstashToken();
  if (!url || !token) return null;
  const k = String(limit);
  let rl = upstash.get(k);
  if (!rl) {
    rl = new Ratelimit({ redis: new Redis({ url, token }), limiter: Ratelimit.slidingWindow(limit, "60 s"), prefix: `baremetal:rl:${k}` });
    upstash.set(k, rl);
  }
  return rl;
}

/** Sliding-window limit per minute. Upstash when configured, in-memory otherwise. */
export async function rateLimit(key: string, perMinute: number): Promise<LimitResult> {
  if (process.env.GAME_DISABLE_RATELIMIT === "1") return { ok: true, retryAfterMs: 0 };
  const rl = upstashLimiter(perMinute);
  if (rl) {
    try {
      const r = await rl.limit(key);
      return { ok: r.success, retryAfterMs: r.success ? 0 : Math.max(0, r.reset - Date.now()) };
    } catch {
      // Fall through to memory if Redis is unreachable.
    }
  }
  return memoryLimit(key, perMinute, 60_000);
}

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  return (fwd?.split(",")[0] ?? req.headers.get("x-real-ip") ?? "unknown").trim();
}
