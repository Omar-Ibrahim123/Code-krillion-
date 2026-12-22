import { getDb } from "@/src/db/client";
import { error, json, requestNow } from "@/src/lib/http";
import { buildToday } from "@/src/lib/today";
import { getOrCreatePlayerId } from "@/src/player/cookie";

export async function GET(req: Request) {
  try {
    const playerId = await getOrCreatePlayerId();
    return json(await buildToday(getDb(), playerId, requestNow(req)));
  } catch (e) {
    console.error("today failed", e);
    return error("Down for maintenance. The database is not answering.", 503);
  }
}
