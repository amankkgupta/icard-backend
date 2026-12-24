import type { RequestHandler } from "express";

type AuthBody = { name?: unknown; email?: unknown; password?: unknown };
type AuthValidator = RequestHandler<object, unknown, AuthBody | undefined>;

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

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return res
      .status(400)
      .json({ error: { message: "Enter a valid email address" } });
  }

  if (password.length < 6) {
    return res
      .status(400)
      .json({ error: { message: "Password must be at least 6 characters" } });
  }

  next();
};

export const validateLogin: AuthValidator = (req, res, next) => {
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
  next();
};
