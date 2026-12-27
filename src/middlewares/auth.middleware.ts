import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import type { RequestHandler } from "express";

type AuthBody = { name?: unknown; email?: unknown; password?: unknown };
type AuthValidator = RequestHandler<object, unknown, AuthBody | undefined>;

const registrationError = (email: string, password: string) => {
  const trimmedEmail = email.trim();
  if (
    Buffer.byteLength(trimmedEmail) > 254 ||
    !/^[^\s@\0]+@[^\s@\0]+\.[^\s@\0]+$/.test(trimmedEmail)
  ) {
    return "Enter a valid email address";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters";
  }

  if (bcrypt.truncates(password)) {
    return "Password must be at most 72 bytes";
  }
};

// Middleware checks input before the controller runs.
export const validateSignup: AuthValidator = (req, res, next) => {
  const { name, email, password } = req.body || {};

  if (
    typeof name !== "string" ||
    !name.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res
      .status(400)
      .json({ error: { message: "name, email and password are required" } });
  }

  const message = registrationError(email, password);
  if (message) {
    return res.status(400).json({ error: { message } });
  }

  next();
};

export const validateSignin: AuthValidator = (req, res, next) => {
  const { email, password } = req.body || {};
  if (
    typeof email !== "string" ||
    !email.trim() ||
    typeof password !== "string" ||
    !password
  ) {
    return res
      .status(400)
      .json({ error: { message: "email and password are required" } });
  }

  const message = registrationError(email, password);
  if (message) {
    return res.status(400).json({ error: { message } });
  }

  next();
};

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

export const requireUser: RequestHandler = (req, res, next) => {
  const token = /^Bearer (\S+)$/i.exec(req.get("Authorization") ?? "")?.[1];
  try {
    if (token && process.env.JWT_SECRET) {
      const claims = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
      if (typeof claims !== "string" && isUuid(claims.sub)) {
        res.locals.userId = claims.sub;
        next();
        return;
      }
    }
  } catch (error) {
    if (!(error instanceof jwt.JsonWebTokenError)) {
      next(error);
      return;
    }
  }
  res.status(401).json({ error: { message: "A valid bearer token is required" } });
};
