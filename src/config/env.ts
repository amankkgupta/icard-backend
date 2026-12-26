const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT must be an integer between 1 and 65535");
}

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret?.trim()) {
  throw new Error(
    "Set JWT_SECRET in .env or in the environment before starting the server",
  );
}

export const envConfig = {
  port,
  jwtSecret,
  databaseUrl: process.env.DATABASE_URL?.trim(),
  corsOrigin: process.env.CORS_ORIGIN?.trim() || "*",
};
