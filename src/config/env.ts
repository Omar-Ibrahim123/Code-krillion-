import "server-only";
import { createHash } from "node:crypto";

/** Server-only env access. Secrets never leave the server. */
export const env = {
  databaseUrl: () => process.env.DATABASE_URL || process.env.POSTGRES_URL || "",
  anthropicKey: () => process.env.ANTHROPIC_API_KEY || "",
  /**
   * HMAC secret for the player cookie. Falls back to a value derived from the
   * (secret) database URL so a deploy without PLAYER_COOKIE_SECRET still works.
   */
  cookieSecret: () => {
    const s = process.env.PLAYER_COOKIE_SECRET;
    if (s) return s;
    const db = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (db) return createHash("sha256").update("bare-metal-cookie:" + db).digest("hex");
    return "dev-only-bare-metal-cookie-secret";
  },
  adminToken: () => process.env.ADMIN_TOKEN || "",
  cronSecret: () => process.env.CRON_SECRET || "",
  upstashUrl: () => process.env.UPSTASH_REDIS_REST_URL || "",
  upstashToken: () => process.env.UPSTASH_REDIS_REST_TOKEN || "",
  siteUrl: () => process.env.NEXT_PUBLIC_SITE_URL || "",
};
