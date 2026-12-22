import { AdminActionSchema } from "@/src/contracts/api";
import { env } from "@/src/config/env";
import { getDb } from "@/src/db/client";
import { adminAct, adminQueue } from "@/src/db/queries/admin";
import { bearerOk } from "@/src/lib/auth";
import { error, json, readJson } from "@/src/lib/http";

export async function GET(req: Request) {
  if (!bearerOk(req, env.adminToken())) return error("Unauthorized", 401);
  return json(await adminQueue(getDb()));
}

export async function POST(req: Request) {
  if (!bearerOk(req, env.adminToken())) return error("Unauthorized", 401);
  const body = AdminActionSchema.safeParse(await readJson(req));
  if (!body.success) return error("Bad request", 400);
  const r = await adminAct(getDb(), body.data.verdictId, body.data.action, body.data.canonicalId);
  if (!r.ok) return error(r.error ?? "failed", 400);
  return json({ ok: true });
}
