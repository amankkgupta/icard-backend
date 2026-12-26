import bcrypt from "bcryptjs";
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
};

const passwordLengthError = (password: string) =>
  bcrypt.truncates(password) ? "Password must be at most 72 bytes" : undefined;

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

  const message =
    registrationError(email, password) ?? passwordLengthError(password);
  if (message) {
    return res.status(400).json({ error: { message } });
  }

  next();
};

export const validateSignin =
  (allowRegistration: boolean): AuthValidator =>
  (req, res, next) => {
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

    const message =
      (allowRegistration ? registrationError(email, password) : undefined) ??
      passwordLengthError(password);
    if (message) {
      return res.status(400).json({ error: { message } });
    }

    next();
  };


