import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { envConfig } from "../config/env.ts";
import * as users from "../models/user.model.ts";
import type { User } from "../models/user.model.ts";

export type LoginInput = { email: string; password: string };
export type SignupInput = LoginInput & { name: string };

const publicUser = ({ id, name, email }: User) => ({ id, name, email });

const tokenFor = (user: User) =>
  jwt.sign({ sub: user.id }, envConfig.jwtSecret, {
    expiresIn: "1h",
  });

const authenticate = async (user: User | undefined, password: string) => {
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw Object.assign(new Error("Invalid email or password"), {
      statusCode: 401,
    });
  }

  return { user: publicUser(user), token: tokenFor(user) };
};

// Services contain the signup and login steps, without HTTP details.
export const signup = async ({ name, email, password }: SignupInput) => {
  const normalizedEmail = email.trim().toLowerCase();

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await users.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
  });

  if (!user) {
    throw Object.assign(new Error("Email is already registered"), {
      statusCode: 409,
    });
  }

  return { user: publicUser(user), token: tokenFor(user) };
};

export const signin = async ({ email, password }: LoginInput) => {
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await users.findByEmail(normalizedEmail);
  if (existingUser) {
    return { ...(await authenticate(existingUser, password)), created: false };
  }

  const user = await users.create({
    name: null,
    email: normalizedEmail,
    password: await bcrypt.hash(password, 10),
  });
  if (user) {
    return { user: publicUser(user), token: tokenFor(user), created: true };
  }

  // A concurrent request registered this email. Verify its stored password.
  const registeredUser = await users.findByEmail(normalizedEmail);
  return { ...(await authenticate(registeredUser, password)), created: false };
};
