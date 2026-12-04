import "server-only";
import { NextResponse } from "next/server";

export function json<T>(body: T, init?: number | ResponseInit): NextResponse {
  const i = typeof init === "number" ? { status: init } : init;
  return NextResponse.json(body, { ...i, headers: { "cache-control": "no-store", ...(i?.headers ?? {}) } });
}

export function error(message: string, status: number, extra: Record<string, unknown> = {}): NextResponse {
  return json({ error: message, ...extra }, status);
}

/**
 * The request's notion of "now". Tests can pin it with the x-trench-now header,
 * but only when TRENCH_TEST_CLOCK=1 is set on the server.
 */
export function requestNow(req: Request): Date {
  if (process.env.TRENCH_TEST_CLOCK === "1") {
    const h = req.headers.get("x-trench-now");
    if (h && !Number.isNaN(Date.parse(h))) return new Date(h);
  }
  return new Date();
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
