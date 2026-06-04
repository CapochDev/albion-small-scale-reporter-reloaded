import { neon } from "@neondatabase/serverless";

// HTTP/fetch-based Postgres client — serverless-safe (no TCP pool to leak across
// Lambda freeze/thaw). Uses the pooled Neon connection string; TLS is handled by
// the driver, so no `ssl` option is needed.
if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set (see .env.example)");
}

export const sql = neon(process.env.DATABASE_URL);
