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

// Services contain the signup and login steps, without HTTP details.
export const signup = async ({ name, email, password }: SignupInput) => {
  const normalizedEmail = email.trim().toLowerCase();

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = users.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
  });

  return { user: publicUser(user), token: tokenFor(user) };
};

export const login = async ({ email, password }: LoginInput) => {
  const user = users.findByEmail(email.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw Object.assign(new Error("Invalid email or password"), {
      statusCode: 401,
    });
  }

  return { user: publicUser(user), token: tokenFor(user) };
};
