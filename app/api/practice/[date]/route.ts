import type { PracticeResponse } from "@/src/contracts/api";
import { getDb } from "@/src/db/client";
import { getDay } from "@/src/db/queries/content";
import { diveNumber, isValidDate, utcDate } from "@/src/game/day";
import { error, json, requestNow } from "@/src/lib/http";

/** A past dive's prompts for practice mode. */
export async function GET(req: Request, ctx: { params: Promise<{ date: string }> }) {
  const { date } = await ctx.params;
  if (!isValidDate(date) || date >= utcDate(requestNow(req))) return error("Practice is for past dives.", 404);
  const day = await getDay(getDb(), date);
  if (!day) return error("No run on that date.", 404);
  const body: PracticeResponse = {
    date,
    number: diveNumber(date),
    prompts: day.map(({ slot, prompt }) => ({ slot, id: prompt.id, text: prompt.text, category: prompt.category, difficulty: prompt.difficulty })),
  };
  return json(body);
}
