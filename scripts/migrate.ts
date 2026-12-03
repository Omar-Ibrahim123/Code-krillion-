/** Apply drizzle migrations. Runs before `next build` on Vercel when DATABASE_URL is set. */
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

async function main() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (!url) {
    console.log("migrate: no DATABASE_URL, skipping");
    return;
  }
  const pool = new Pool({
    connectionString: url,
    ssl: /sslmode=require|neon\.tech/.test(url) ? { rejectUnauthorized: false } : undefined,
  });
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  await pool.end();
  console.log("migrate: done");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
