import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { env } from "@/src/config/env";

export const PLAYER_COOKIE = "trench_pid";
const ONE_YEAR_S = 60 * 60 * 24 * 400;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

function sign(id: string): string {
  return createHmac("sha256", env.cookieSecret()).update(id).digest("base64url");
}

export function encodePlayerCookie(id: string): string {
  return `${id}.${sign(id)}`;
}

/** Returns the player id if the cookie value is well formed and correctly signed. */
export function decodePlayerCookie(value: string | undefined): string | null {
  if (!value) return null;
  const dot = value.lastIndexOf(".");
  if (dot < 0) return null;
  const id = value.slice(0, dot);
  const sig = value.slice(dot + 1);
  if (!UUID_RE.test(id)) return null;
  const expected = Buffer.from(sign(id));
  const got = Buffer.from(sig);
  if (expected.length !== got.length || !timingSafeEqual(expected, got)) return null;
  return id;
}

/** Read the signed player cookie, or mint a new anonymous id and set it. */
export async function getOrCreatePlayerId(): Promise<string> {
  const jar = await cookies();
  const existing = decodePlayerCookie(jar.get(PLAYER_COOKIE)?.value);
  if (existing) return existing;
  const id = randomUUID();
  jar.set(PLAYER_COOKIE, encodePlayerCookie(id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR_S,
  });
  return id;
}

/** Read-only: the player id, or null when there is no valid cookie. */
export async function getPlayerId(): Promise<string | null> {
  const jar = await cookies();
  return decodePlayerCookie(jar.get(PLAYER_COOKIE)?.value);
}
