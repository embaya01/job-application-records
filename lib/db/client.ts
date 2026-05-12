import { neon, type NeonQueryFunction } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

let _db: NeonHttpDatabase<typeof schema> | null = null;

function getDb(): NeonHttpDatabase<typeof schema> {
  if (_db) return _db;
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is not set. Run `vercel env pull .env.local` after linking the project, or copy .env.example to .env.local."
    );
  }
  const client: NeonQueryFunction<false, false> = neon(url);
  _db = drizzle({ client, schema });
  return _db;
}

export const db = new Proxy({} as NeonHttpDatabase<typeof schema>, {
  get(_target, prop) {
    const inner = getDb() as unknown as Record<string | symbol, unknown>;
    const value = inner[prop];
    return typeof value === "function" ? value.bind(inner) : value;
  },
});
