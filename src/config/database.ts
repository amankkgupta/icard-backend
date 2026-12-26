import { neon } from "@neondatabase/serverless";
import { envConfig } from "./env.ts";

if (!envConfig.databaseUrl) {
  throw new Error("Set DATABASE_URL to your Neon connection string");
}

export const sql = neon(envConfig.databaseUrl);
