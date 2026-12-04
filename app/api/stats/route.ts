import { getDb } from "@/src/db/client";
import { playerStats } from "@/src/db/queries/results";
import { utcDate } from "@/src/game/day";
import { json, requestNow } from "@/src/lib/http";
import { getOrCreatePlayerId } from "@/src/player/cookie";

export async function GET(req: Request) {
  const playerId = await getOrCreatePlayerId();
  return json(await playerStats(getDb(), playerId, utcDate(requestNow(req))));
}
