/** Load every prompt in content/ into the db (idempotent; unchanged prompts are skipped). */
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import bank from "../content/bank.generated.json";
import type { PromptFile } from "../src/contracts/prompt";
import * as schema from "../src/db/schema";
import type { Db } from "../src/db/client";
import { syncPrompt } from "../src/db/queries/content";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({ connectionString: url, ssl: /sslmode=require|neon\.tech/.test(url) ? { rejectUnauthorized: false } : undefined });
  const db = drizzle(pool, { schema }) as unknown as Db;
  let n = 0;
  for (const p of bank as PromptFile[]) {
    await syncPrompt(db, p);
    n++;
  }
  await pool.end();
  console.log(`seeded ${n} prompts`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
