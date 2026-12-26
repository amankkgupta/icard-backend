import { defineConfig } from "drizzle-kit";

const databaseUrl = process.env.DATABASE_URL?.trim();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./db",
  ...(databaseUrl ? { dbCredentials: { url: databaseUrl } } : {}),
});
