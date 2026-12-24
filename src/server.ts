import cors from "cors";
import express from "express";
import type { ErrorRequestHandler } from "express";
import { envConfig } from "./config/env.ts";
import authRouter from "./routes/auth.routes.ts";

const app = express();

app.use(cors({ origin: envConfig.corsOrigin }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(["/api/auth", "/api/v1/auth"], authRouter);

const handleError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const statusCode =
    error instanceof Error && "statusCode" in error
      ? error.statusCode
      : undefined;

  if (
    error instanceof Error &&
    typeof statusCode === "number" &&
    Number.isInteger(statusCode) &&
    statusCode >= 400 &&
    statusCode < 500
  ) {
    const message =
      "type" in error && error.type === "entity.parse.failed"
        ? "Invalid JSON body"
        : error.message;
    res.status(statusCode).json({ error: { message } });
    return;
  }

  console.error(error);
  res.status(500).json({ error: { message: "Internal server error" } });
};

app.use(handleError);

app.listen(envConfig.port, (error?: Error) => {
  if (error) {
    console.error(`Could not listen on port ${envConfig.port}`, error);
    process.exitCode = 1;
    return;
  }

  console.log(`Server listening on port ${envConfig.port}`);
});
