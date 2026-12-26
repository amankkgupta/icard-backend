import cors from "cors";
import express from "express";
import type { ErrorRequestHandler } from "express";
import { envConfig } from "./config/env.ts";
import authRouter from "./routes/auth.routes.ts";

const app = express();

app.use(cors({ origin: envConfig.corsOrigin }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", authRouter);

app.listen(envConfig.port, (error?: Error) => {
  if (error) {
    console.error(`Could not listen on port ${envConfig.port}`, error);
    process.exitCode = 1;
    return;
  }

  console.log(`Server listening on port ${envConfig.port}`);
});
