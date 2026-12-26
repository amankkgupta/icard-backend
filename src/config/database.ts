import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

if (!process.env.DATABASE_URL) {
  throw new Error("Set DATABASE_URL to your Neon connection string");
}

export const db = drizzle({ client: neon(process.env.DATABASE_URL) });
