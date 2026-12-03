import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { env } from "@/src/config/env";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

const g = globalThis as unknown as { __trenchPool?: Pool; __trenchDb?: Db };

function needsSsl(url: string): boolean {
  return /sslmode=require|neon\.tech|vercel-storage/.test(url);
}

export function getDb(): Db {
  if (g.__trenchDb) return g.__trenchDb;
  const url = env.databaseUrl();
  if (!url) throw new Error("DATABASE_URL is not set");
  const pool = new Pool({
    connectionString: url,
    max: 5,
    ssl: needsSsl(url) ? { rejectUnauthorized: false } : undefined,
  });
  g.__trenchPool = pool;
  g.__trenchDb = drizzle(pool, { schema });
  return g.__trenchDb;
}
