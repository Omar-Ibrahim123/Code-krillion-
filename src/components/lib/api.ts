import { z } from "zod";
import { ErrorResponseSchema, StartResponseSchema } from "@/src/contracts/api";

/** /api/start also returns the revealed prompt text (not yet in the shared contract). */
export const StartWithTextSchema = StartResponseSchema.extend({ text: z.string() });

export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; error: string; retryAfterMs?: number; body?: unknown };

/** Fetch JSON and validate it with a Zod schema. Never throws. */
export async function apiFetch<S extends z.ZodType>(
  url: string,
  schema: S,
  init?: RequestInit,
): Promise<ApiResult<z.infer<S>>> {
  let res: Response;
  try {
    res = await fetch(url, { cache: "no-store", ...init });
  } catch {
    return { ok: false, status: 0, error: "Lost the connection. Try again." };
  }
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  if (!res.ok) {
    const e = ErrorResponseSchema.safeParse(body);
    return {
      ok: false,
      status: res.status,
      error: e.success ? e.data.error : `Request failed (${res.status}).`,
      retryAfterMs: e.success ? e.data.retryAfterMs : undefined,
      body,
    };
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return { ok: false, status: res.status, error: "The server said something odd. Try again.", body };
  return { ok: true, status: res.status, data: parsed.data };
}

export function postJson<S extends z.ZodType>(url: string, schema: S, payload: unknown, headers: Record<string, string> = {}) {
  return apiFetch(url, schema, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(payload),
  });
}
