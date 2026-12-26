import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { db } from "../config/database.ts";
import { users } from "../db/schema.ts";

type User = typeof users.$inferSelect;
export type LoginInput = { email: string; password: string };
export type SignupInput = LoginInput & { name: string };

const publicUser = ({ id, name, email }: User) => ({ id, name, email });

const tokenFor = (user: User) =>
  jwt.sign({ sub: user.id }, process.env.JWT_SECRET!, {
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

export const signup = async ({ name, email, password }: SignupInput) => {
  const normalizedEmail = email.trim().toLowerCase();

  const hashedPassword = await bcrypt.hash(password, 10);
  const [user] = await db
    .insert(users)
    .values({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
    })
    .onConflictDoNothing({ target: users.email })
    .returning();

  if (!user) {
    throw Object.assign(new Error("Email is already registered"), {
      statusCode: 409,
    });
  }

  return { user: publicUser(user), token: tokenFor(user) };
};

export const signin = async ({ email, password }: LoginInput) => {
  const normalizedEmail = email.trim().toLowerCase();
  const emailMatches = eq(users.email, normalizedEmail);
  const [existingUser] = await db.select().from(users).where(emailMatches);
  if (existingUser) {
    return { ...(await authenticate(existingUser, password)), created: false };
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const [user] = await db
    .insert(users)
    .values({ name: null, email: normalizedEmail, password: hashedPassword })
    .onConflictDoNothing({ target: users.email })
    .returning();
  if (user) {
    return { user: publicUser(user), token: tokenFor(user), created: true };
  }

  // A concurrent request registered this email. Verify its stored password.
  const [registeredUser] = await db.select().from(users).where(emailMatches);
  return { ...(await authenticate(registeredUser, password)), created: false };
};
