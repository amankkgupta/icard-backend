import cors from "cors";
import { DrizzleQueryError } from "drizzle-orm";
import express from "express";
import type { ErrorRequestHandler } from "express";
import { logRequest } from "./middlewares/logger.middleware.ts";
import authRouter from "./routes/auth.routes.ts";
import ordersRouter from "./routes/order.routes.ts";
import paymentsRouter from "./routes/payment.routes.ts";

const app = express();

app.use(logRequest);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/orders", ordersRouter);
app.use("/api/v1/payments", paymentsRouter);

app.get("/", (_req, res) => {
  res.send("Hello Aman");
});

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

  if (error instanceof DrizzleQueryError) {
    console.error("Database query failed");
  } else {
    console.error(error);
  }
  res.status(500).json({ error: { message: "Internal server error" } });
};

app.use(handleError);

app.listen(process.env.PORT, (error?: Error) => {
  if (error) {
    console.error(`Could not listen on port ${process.env.PORT}`, error);
    process.exitCode = 1;
    return;
  }
  console.log(`Server listening on port ${process.env.PORT}`);
});
