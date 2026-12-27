import type { RequestHandler } from "express";

const sensitiveField = /password|passwd|token|secret|authorization|cookie|apikey|cardnumber|cvv|cvc|checkouturl|^pin$|^otp$/i;

function redact(value: unknown, depth = 0): unknown {
  if (value === null || typeof value !== "object") return value;
  if (depth >= 20) return "[Truncated]";
  if (Array.isArray(value)) return value.map((item) => redact(item, depth + 1));

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      sensitiveField.test(key.replace(/[^a-z0-9]/gi, ""))
        ? "[Redacted]"
        : redact(item, depth + 1),
    ]),
  );
}

function readResponseBody(chunk: unknown, contentType: string): unknown {
  const isJson = /(?:\/|\+)json(?:\s*;|$)/i.test(contentType);
  const isText = /^text\//i.test(contentType);
  if (!isJson && !isText) return null;

  const body = Buffer.isBuffer(chunk) ? chunk.toString("utf8") : chunk;
  if (typeof body !== "string" || body.length === 0) return null;
  if (!isJson) return body;

  try {
    return redact(JSON.parse(body));
  } catch {
    return "[Invalid JSON]";
  }
}

export const captureRequestParams: RequestHandler = (req, res, next) => {
  // Express can restore req.params after the route yields to another handler.
  res.locals.requestLogParams = req.params;
  next();
};

export const logRequest: RequestHandler = (req, res, next) => {
  const start = performance.now();
  const { method, path } = req;
  const end = res.end;
  let responseChunk: unknown;

  res.end = function (this: typeof res, ...args: unknown[]) {
    if (!this.writableEnded) {
      [responseChunk] = args;
    }
    return Reflect.apply(end, this, args);
  };

  res.once("close", () => {
    const endpoint = `${method} ${path}`;
    const status = res.headersSent ? res.statusCode : null;
    const durationMs = Math.round(performance.now() - start);
    const details = {
      endpoint,
      method,
      path,
      status,
      durationMs,
      completed: res.writableFinished,
      body: redact(req.body) ?? null,
      params: redact(res.locals.requestLogParams ?? req.params ?? {}),
      query: redact(req.query ?? {}),
      responseBody: readResponseBody(responseChunk, String(res.getHeader("Content-Type") ?? "")),
    };

    const summary = `HTTP ${endpoint} | ${status ?? "no status"} | ${durationMs} ms`;
    console.info(`${summary}\n${JSON.stringify(details, null, 2)}`);
  });

  next();
};
